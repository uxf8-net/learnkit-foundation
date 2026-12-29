// Vite turns `import source from './file.tsx?raw'` into the file's text.
declare module '*?raw' {
  const source: string;
  export default source;
}
