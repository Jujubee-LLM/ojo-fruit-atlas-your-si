const fs = require('node:fs');
const path = require('node:path');

module.exports = function createPageTemplateResolver(prototypeRoot) {
  const legacyPageTemplate = './src/template.html';
  const pageTemplate = (pageId) => {
    const managedTemplate = `./src/pages/${pageId}/template.build.html`;
    return fs.existsSync(path.resolve(prototypeRoot, managedTemplate)) ? managedTemplate : legacyPageTemplate;
  };

  // Imported pages can still depend on a stylesheet linked by their original shell.
  const legacyStylesheetPatterns = (pageIds) => {
    if (!pageIds.some((pageId) => pageTemplate(pageId) === legacyPageTemplate)) return [];
    const template = fs.readFileSync(path.resolve(prototypeRoot, legacyPageTemplate), 'utf-8');
    const publicDir = path.resolve(prototypeRoot, 'public');
    const stylesheets = new Set();
    for (const link of template.replace(/<!--[^]*?-->/g, '').matchAll(/<link\b[^>]*>/gi)) {
      const attributes = link[0];
      if (!/\srel\s*=\s*(?:"stylesheet"|'stylesheet'|stylesheet(?=[\s/>]))/i.test(attributes)) continue;
      const href = attributes.match(/\shref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i);
      const reference = (href?.[1] ?? href?.[2] ?? href?.[3] ?? '').split(/[?#]/, 1)[0];
      if (!/^(?:\.\/)?[\w.-][\w./-]*\.css$/i.test(reference)) continue;
      const relative = path.posix.normalize(reference);
      if (relative.startsWith('../')) continue;
      const source = path.resolve(publicDir, relative);
      if (fs.statSync(source, { throwIfNoEntry: false })?.isFile()
        && fs.realpathSync(source).startsWith(fs.realpathSync(publicDir) + path.sep)) {
        stylesheets.add(relative);
      }
    }
    return [...stylesheets].map((relative) => ({
      from: path.resolve(publicDir, relative),
      to: relative,
      toType: 'file',
    }));
  };

  return { pageTemplate, legacyStylesheetPatterns };
};
