// =====================================================================
//  seguridad.js: cifrado de contraseñas (hash SHA-256 con crypto.subtle).
//  Nunca se guarda la contraseña: se guarda su "huella" (hash), que no se
//  puede des-hacer. Al iniciar sesión se compara hash con hash.
//  Se mezcla el correo con la clave ("sal") para que dos personas con la
//  misma clave tengan hashes distintos.
//  OJO: crypto.subtle solo existe en páginas seguras (https o localhost).
// =====================================================================
export async function hashClave(correo, clave) {
  const cripto = globalThis.crypto
  if (!cripto || !cripto.subtle) {
    throw new Error('crypto.subtle no está disponible (usa https o localhost)')
  }
  const bytes = new TextEncoder().encode(`${correo}:${clave}`) // texto -> bytes
  const huella = await cripto.subtle.digest('SHA-256', bytes) // bytes -> hash
  // El hash se pasa a texto hexadecimal (64 caracteres) para poder guardarlo en JSON
  return Array.from(new Uint8Array(huella))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}
