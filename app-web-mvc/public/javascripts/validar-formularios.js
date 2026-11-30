// =====================================================================
// public/javascripts/validar-formularios.js - INTERACCIÓN en el cliente
// ---------------------------------------------------------------------
// Complementa la validación del servidor (que es la definitiva):
//   1) Validación de formularios (Bootstrap) y coincidencia de contraseñas.
//   2) Alertas Bootstrap generadas desde JS (sin alert() nativo).
//   3) Modal de confirmación reutilizable (sin confirm() nativo).
//   4) Mostrar / ocultar contraseña (botón con ojito).
//   5) Validación y vista previa inmediata de la fotografía.
// =====================================================================

document.addEventListener('DOMContentLoaded', () => {

  // ---------------------------------------------------------------
  // Utilidad: muestra una alerta Bootstrap 5 en el contenedor del formulario.
  // Se construye con createElement/textContent (sin innerHTML) por seguridad.
  // ---------------------------------------------------------------
  function mostrarAlerta(texto, tipo = 'danger', icono = 'bi-x-octagon-fill') {
    const contenedor = document.getElementById('alerta-formulario');
    if (!contenedor) return;

    const alerta = document.createElement('div');
    alerta.className = `alert alert-${tipo} alert-dismissible fade show d-flex align-items-center`;
    alerta.setAttribute('role', 'alert');

    const i = document.createElement('i');
    i.className = `bi ${icono} fs-5 me-2`;

    const mensaje = document.createElement('div');
    mensaje.textContent = texto;

    const cerrar = document.createElement('button');
    cerrar.type = 'button';
    cerrar.className = 'btn-close';
    cerrar.setAttribute('data-bs-dismiss', 'alert');
    cerrar.setAttribute('aria-label', 'Cerrar');

    alerta.append(i, mensaje, cerrar);
    contenedor.replaceChildren(alerta);
  }

  // ---------------------------------------------------------------
  // 1) Coincidencia de contraseñas (alta y edición de usuarios)
  // ---------------------------------------------------------------
  // Devuelve true si coinciden (o si el formulario no tiene estos campos).
  function validarPasswords(form) {
    const password = form.querySelector('#password');
    const confirmar = form.querySelector('#confirmarPassword');
    if (!password || !confirmar) return true;

    const coinciden = password.value === confirmar.value;
    // setCustomValidity hace que checkValidity() falle si no coinciden.
    confirmar.setCustomValidity(coinciden ? '' : 'Las contraseñas no coinciden');
    return coinciden;
  }

  // ---------------------------------------------------------------
  // 2) Validación de formularios con clase needs-validation
  // ---------------------------------------------------------------
  document.querySelectorAll('form.needs-validation').forEach((form) => {
    // Re-evaluar la coincidencia mientras se escribe (quita el error al corregirlo).
    const password = form.querySelector('#password');
    const confirmar = form.querySelector('#confirmarPassword');
    [password, confirmar].forEach((campo) => {
      if (campo) campo.addEventListener('input', () => validarPasswords(form));
    });

    form.addEventListener('submit', (evento) => {
      // Limpia la alerta anterior del cliente.
      const contenedor = document.getElementById('alerta-formulario');
      if (contenedor) contenedor.replaceChildren();

      // Validación extra para la foto: tipo y tamaño (si el formulario tiene archivo).
      const inputFoto = form.querySelector('input[type="file"]');
      let valido = true;
      if (inputFoto && !validarFoto(form, inputFoto)) valido = false;

      // Contraseñas: bloqueamos el envío con una alerta Bootstrap.
      if (!validarPasswords(form)) {
        mostrarAlerta('Las contraseñas no coinciden. Volvé a escribirlas en ambos campos.');
        valido = false;
      }

      // checkValidity() evalúa required, minlength, min, type, etc.
      if (!form.checkValidity()) valido = false;

      if (!valido) {
        evento.preventDefault();
        evento.stopPropagation();
      }

      // Bootstrap muestra los mensajes de error (.invalid-feedback) cuando existe esta clase.
      form.classList.add('was-validated');
    });
  });

  // ---------------------------------------------------------------
  // 3) Validación de la fotografía antes de enviarla
  // ---------------------------------------------------------------
  // Devuelve true si el archivo es aceptable (o no hay archivo).
  function validarFoto(form, input) {
    const archivo = input.files[0];
    const mensajeError = document.getElementById('error-fotografia');

    // Sin archivo: dejamos que "required" (en el alta) decida.
    if (!archivo) {
      input.setCustomValidity('');
      return true;
    }

    // Formatos permitidos, leídos del atributo data-formatos del formulario.
    const formatos = (form.dataset.formatos || '').split(',');
    const tamanoMax = Number(form.dataset.maxBytes || 2097152);

    if (!formatos.includes(archivo.type)) {
      input.setCustomValidity('Formato no permitido');
      if (mensajeError) mensajeError.textContent = 'Use una imagen JPG, PNG o WEBP.';
      return false;
    }

    if (archivo.size > tamanoMax) {
      input.setCustomValidity('Archivo demasiado grande');
      if (mensajeError) mensajeError.textContent = 'La imagen supera los 2 MB.';
      return false;
    }

    input.setCustomValidity('');
    return true;
  }

  // ---------------------------------------------------------------
  // 4) Vista previa inmediata de la fotografía (alta y edición de productos)
  // ---------------------------------------------------------------
  const inputFoto = document.getElementById('fotografia');
  const contenedorPreview = document.getElementById('contenedor-preview');
  const vistaPrevia = document.getElementById('vista-previa');
  const tituloPreview = document.getElementById('titulo-preview');
  const btnQuitarFoto = document.getElementById('btn-quitar-foto');

  if (inputFoto && contenedorPreview && vistaPrevia) {
    // Foto ya guardada del producto (solo existe en edición).
    const fotoActual = contenedorPreview.dataset.fotoActual || '';
    // URL temporal creada con URL.createObjectURL (se libera al cambiar).
    let urlTemporal = null;

    function liberarUrlTemporal() {
      if (urlTemporal) {
        URL.revokeObjectURL(urlTemporal);
        urlTemporal = null;
      }
    }

    // Muestra la foto guardada (edición) u oculta la preview (alta).
    function mostrarFotoActual() {
      if (fotoActual) {
        vistaPrevia.src = fotoActual;
        tituloPreview.textContent = 'Imagen actual';
        contenedorPreview.classList.remove('d-none');
      } else {
        vistaPrevia.removeAttribute('src');
        contenedorPreview.classList.add('d-none');
      }
    }

    inputFoto.addEventListener('change', () => {
      const archivo = inputFoto.files[0];
      liberarUrlTemporal();

      if (archivo && archivo.type.startsWith('image/')) {
        urlTemporal = URL.createObjectURL(archivo);
        vistaPrevia.src = urlTemporal;
        tituloPreview.textContent = 'Nueva imagen seleccionada';
        contenedorPreview.classList.remove('d-none');
      } else {
        mostrarFotoActual();
      }
    });

    // "Quitar / Cambiar imagen": limpia el input y restaura o oculta la preview.
    if (btnQuitarFoto) {
      btnQuitarFoto.addEventListener('click', () => {
        inputFoto.value = '';
        inputFoto.setCustomValidity('');
        liberarUrlTemporal();
        mostrarFotoActual();
      });
    }
  }

  // ---------------------------------------------------------------
  // 5) Modal de confirmación reutilizable (reemplaza confirm() nativo)
  // ---------------------------------------------------------------
  const modalEl = document.getElementById('modalConfirmacion');
  const formularios = document.querySelectorAll('form[data-confirm]');

  if (modalEl && window.bootstrap && formularios.length) {
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const cabecera = document.getElementById('modalConfirmacionCabecera');
    const titulo = document.getElementById('modalConfirmacionTituloTexto');
    const texto = document.getElementById('modalConfirmacionTexto');
    const botonConfirmar = document.getElementById('modalConfirmacionBoton');
    const textoBoton = document.getElementById('modalConfirmacionBotonTexto');
    let formularioPendiente = null;

    // Interceptamos el envío: no se envía hasta que el usuario confirme en el modal.
    formularios.forEach((form) => {
      form.addEventListener('submit', (evento) => {
        evento.preventDefault();
        formularioPendiente = form;

        const variante = form.dataset.confirmVariante || 'danger';
        cabecera.className = `modal-header text-white bg-${variante}`;
        botonConfirmar.className = `btn btn-${variante}`;
        titulo.textContent = form.dataset.confirmTitulo || 'Confirmar acción';
        texto.textContent = form.dataset.confirm;        // texto dinámico
        textoBoton.textContent = form.dataset.confirmBoton || 'Confirmar';

        modal.show();
      });
    });

    botonConfirmar.addEventListener('click', () => {
      if (!formularioPendiente) return;
      const form = formularioPendiente;
      formularioPendiente = null;
      modal.hide();
      // form.submit() envía directamente sin volver a disparar el evento "submit".
      form.submit();
    });
  }

  // ---------------------------------------------------------------
  // 6) Mostrar / ocultar contraseña (botón con ojito)
  // ---------------------------------------------------------------
  document.querySelectorAll('[data-toggle-password]').forEach((boton) => {
    boton.addEventListener('click', () => {
      const campo = document.getElementById(boton.dataset.togglePassword);
      const icono = boton.querySelector('i');
      if (!campo) return;

      const mostrar = campo.type === 'password';
      campo.type = mostrar ? 'text' : 'password';
      if (icono) icono.className = mostrar ? 'bi bi-eye-slash' : 'bi bi-eye';

      const etiqueta = mostrar ? 'Ocultar contraseña' : 'Mostrar contraseña';
      boton.setAttribute('aria-label', etiqueta);
      boton.title = etiqueta;
    });
  });
});
