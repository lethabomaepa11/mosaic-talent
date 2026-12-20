import config from "./playwright.config"; export default { ...config, webServer: undefined, use: { ...config.use, storageState: process.env.PLAYWRIGHT_PREVIEW_STATE } };
