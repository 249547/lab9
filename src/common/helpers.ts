import hbs from 'hbs';

export function registerHelpers(engine: typeof hbs) {
  const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  engine.registerHelper('money', (cents: number) => usd.format((cents ?? 0) / 100));
  engine.registerHelper('eq', (a: unknown, b: unknown) => a === b);
  engine.registerHelper('gt', (a: number, b: number) => a > b);
  engine.registerHelper('selected', (a: unknown, b: unknown) => (a === b ? 'selected' : ''));
  engine.registerHelper('checked', (a: unknown, b: unknown) => (a === b ? 'checked' : ''));
  engine.registerHelper('plural', (n: number, one: string, many: string) => (n === 1 ? one : many));
  engine.registerHelper('rating', (value: number) => (value ? Number(value).toFixed(1) : ''));
  engine.registerHelper('json', (value: unknown) => JSON.stringify(value));
  engine.registerHelper('date', (value: string | Date) =>
    new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
  );
  engine.registerHelper('stars', (value: number) => {
    const filled = Math.max(0, Math.min(5, Math.round(value || 0)));
    const html =
      `<span class="stars" role="img" aria-label="${filled} out of 5 stars">` +
      '★'.repeat(filled) +
      `<span class="stars-off">${'★'.repeat(5 - filled)}</span></span>`;
    return new engine.handlebars.SafeString(html);
  });
}
