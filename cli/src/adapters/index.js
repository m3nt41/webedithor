// Cada adaptador declara todos los archivos antes de que publish compruebe y escriba el conjunto.
// Los nombres son fijos. No se toman rutas del proyecto ni se usa la red.

export const ADAPTERS = {
  static: {
    summary: 'A folder with index.html, ready for any static host (Netlify drop, Cloudflare Pages, S3, your own server...)',
    prepare({ html }) {
      return {
        outputs: [{ name: 'index.html', content: html }],
        next: ['Upload the contents of the folder to your static host.'],
      };
    },
  },
  'github-pages': {
    summary: 'Like "static", plus .nojekyll so GitHub Pages serves the file as is',
    prepare({ html }) {
      return {
        outputs: [{ name: '.nojekyll', content: '', marker: true }, { name: 'index.html', content: html }],
        next: [
          'Commit the contents of the folder to the branch GitHub Pages serves (for example gh-pages), or to /docs on main.',
          'Enable Pages in the repository Settings -> Pages.',
        ],
      };
    },
  },
};
