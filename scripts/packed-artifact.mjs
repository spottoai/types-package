/** npm 11 returns an array. npm 12 keys pack metadata by package name. */
export function packedArtifactFilename(output) {
  const metadata = JSON.parse(output);
  const [artifact] = Array.isArray(metadata) ? metadata : Object.values(metadata ?? {});
  if (typeof artifact?.filename !== 'string' || !/^[\w.+-]+\.tgz$/.test(artifact.filename)) {
    throw new Error('npm pack did not return an artifact filename.');
  }
  return artifact.filename;
}
