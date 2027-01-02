// Las salidas nuevas siempre se crean en exclusiva. Solo se reemplaza HTML regenerable.
import {
  closeSync, constants, fchmodSync, fchownSync, fstatSync, lstatSync,
  mkdirSync, openSync, renameSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, extname, join } from 'node:path';
import { CliError } from './errors.js';

const sameFile = (a, b) => a.dev === b.dev && a.ino === b.ino;

function inspect(input, { path, marker }) {
  const info = lstatSync(path, { bigint: true, throwIfNoEntry: false });
  if (!info) return;
  if (info.isSymbolicLink()) throw new CliError(`refusing to write through symbolic link "${path}".`);
  if (!info.isFile()) throw new CliError(`"${path}" is not a regular file.`);
  if (sameFile(input, info)) throw new CliError(`"${path}" is the input file. Choose a different output path.`);
  if (marker) {
    if (info.size !== 0n) throw new CliError(`"${path}" is not empty. Choose another output folder.`);
    return info;
  }
  if (!['.html', '.htm'].includes(extname(path).toLowerCase())) {
    throw new CliError(`cannot overwrite "${path}". Choose a new file or an existing .html or .htm file.`);
  }
  // Un directorio escribible podría permitir reemplazar incluso un archivo de solo lectura.
  if (!(info.mode & 0o222n)) throw new CliError(`"${path}" is read-only.`);
  // Abrir sin truncar comprueba también los permisos efectivos de Windows.
  const fd = openSync(path, constants.O_WRONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    if (!sameFile(info, fstatSync(fd, { bigint: true }))) {
      throw new CliError(`"${path}" changed during export. Try again.`);
    }
  } finally { closeSync(fd); }
  return info;
}

function replaceHtml(input, output, previous) {
  const { path, content } = output;
  const temp = join(dirname(path), '.webedithor-' + randomUUID() + '.tmp');
  const fd = openSync(temp, 'wx', 0o600);
  let replaced = false;
  try {
    try {
      writeFileSync(fd, content);
      if (process.platform !== 'win32') {
        const owner = fstatSync(fd, { bigint: true });
        if (owner.uid !== previous.uid || owner.gid !== previous.gid) {
          fchownSync(fd, Number(previous.uid), Number(previous.gid));
        }
        fchmodSync(fd, Number(previous.mode & 0o777n));
      }
    } finally { closeSync(fd); }

    // No sustituir un archivo distinto si el destino cambió mientras se generaba el temporal.
    const current = inspect(input, output);
    if (!current || !sameFile(previous, current) || previous.ctimeNs !== current.ctimeNs ||
        previous.mtimeNs !== current.mtimeNs || previous.size !== current.size) {
      throw new CliError(`"${path}" changed during export. Try again.`);
    }
    renameSync(temp, path);
    replaced = true;
  } finally {
    if (!replaced) unlinkSync(temp);
  }
}

/** Comprobar el conjunto antes de escribir. No se promete una transacción entre archivos. */
export function writeOutputs(file, outputs) {
  try {
    const input = statSync(file, { bigint: true });
    const checked = outputs.map(output => ({ output, previous: inspect(input, output) }));
    for (const { output, previous } of checked) {
      if (!previous) {
        mkdirSync(dirname(output.path), { recursive: true });
        writeFileSync(output.path, output.content, { flag: 'wx' });
      } else if (!output.marker) {
        replaceHtml(input, output, previous);
      }
    }
  } catch (e) {
    if (e instanceof CliError || !e.code) throw e;
    throw new CliError(`cannot write output: ${e.message}`);
  }
}
