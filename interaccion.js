'use strict';

const aviso = document.querySelector('#aviso');
const cuadro = document.querySelector('#cuadro');
const escena = document.querySelector('a-scene');
const panel = document.querySelector('#interfaz');
let fotoActiva = null;
let fotoPendiente = null;

const marcadores = ['hiro', 'kanji'].map(id => ({
  entidad: document.getElementById(id),
  indicador: document.getElementById('estado-' + id),
  nombre: id === 'hiro' ? 'Hiro' : 'Kanji'
}));

function mostrarEstado(marcador, detectado) {
  marcador.indicador.textContent = marcador.nombre + (detectado ? ': detectado' : ': buscando');
  marcador.indicador.classList.toggle('detectado', detectado);
}

for (const marcador of marcadores) {
  marcador.entidad.addEventListener('markerFound', () => mostrarEstado(marcador, true));
  marcador.entidad.addEventListener('markerLost', () => mostrarEstado(marcador, false));
}

// AR.js inserta el vídeo delante del contenido HTML al preparar la cámara.
function mantenerControlesEncima() {
  if (escena.nextElementSibling === panel) return;
  escena.after(panel);
}

if (!window.isSecureContext) {
  aviso.textContent = 'Abre la página por HTTPS o desde localhost para permitir la cámara.';
} else if (!window.AFRAME || !window.AFRAME.systems.arjs) {
  aviso.textContent = 'No cargaron las bibliotecas de realidad aumentada. Revisa tu conexión.';
} else {
  window.addEventListener('camera-init', mantenerControlesEncima);
  window.addEventListener('camera-error', () => {
    aviso.textContent = 'No se pudo iniciar la cámara. Revisa el permiso del sitio y vuelve a cargar.';
  });
}

document.querySelector('#luz').addEventListener('click', event => {
  const boton = event.currentTarget;
  const calida = boton.getAttribute('aria-pressed') !== 'true';
  document.querySelector('#luz-escena').setAttribute('light', 'color', calida ? '#ffd1a1' : '#d3e8ff');
  boton.setAttribute('aria-pressed', String(calida));
  boton.textContent = calida ? 'Luz fría' : 'Luz cálida';
});

document.querySelector('#foto').addEventListener('change', event => {
  const archivo = event.target.files[0];
  if (!archivo) return;
  const marco = cuadro.getObject3D?.('mesh');
  if (!marco || !window.AFRAME) {
    aviso.textContent = 'Espera a que cargue la escena y selecciona la foto de nuevo.';
    event.target.value = '';
    return;
  }

  const url = URL.createObjectURL(archivo);
  const imagen = new Image();
  fotoPendiente = imagen;
  imagen.onload = () => {
    URL.revokeObjectURL(url);
    if (fotoPendiente !== imagen) return;
    const lienzo = document.createElement('canvas');
    lienzo.width = 768;
    lienzo.height = 490;
    const ctx = lienzo.getContext('2d');
    const factor = Math.min(lienzo.width / imagen.width, lienzo.height / imagen.height);
    const ancho = imagen.width * factor;
    const alto = imagen.height * factor;
    ctx.fillStyle = '#152936';
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.drawImage(imagen, (lienzo.width - ancho) / 2, (lienzo.height - alto) / 2, ancho, alto);

    const nueva = new AFRAME.THREE.CanvasTexture(lienzo);
    if ('colorSpace' in nueva && AFRAME.THREE.SRGBColorSpace) {
      nueva.colorSpace = AFRAME.THREE.SRGBColorSpace;
    } else {
      nueva.encoding = AFRAME.THREE.sRGBEncoding;
    }
    marco.material.map = nueva;
    marco.material.needsUpdate = true;
    fotoActiva?.dispose();
    fotoActiva = nueva;
    aviso.textContent = 'Foto cargada. Apunta a Hiro para verla en el marco.';
  };
  imagen.onerror = () => {
    URL.revokeObjectURL(url);
    if (fotoPendiente === imagen) aviso.textContent = 'Esa imagen no se pudo abrir. Prueba con un JPG o PNG.';
  };
  imagen.src = url;
});
