declare module 'hbs' {
  const hbs: {
    registerPartials(dir: string, cb?: (err?: Error) => void): void;
    registerHelper(name: string, fn: (...args: any[]) => any): void;
    handlebars: { SafeString: new (value: string) => unknown };
  };
  export default hbs;
}
