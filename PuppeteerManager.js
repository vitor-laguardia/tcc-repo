import { envs } from '../config/envs';
import { PUPPETEER_CONSTANTS } from '../object-repository/test-data/puppeteer';
import puppeteer, { KnownDevices } from 'puppeteer';

class PuppeteerManager {
  static #browser;
  static #page;

  static get page() {
    return this.#page;
  }

  static initBrowserConnection = async (options = {}) => {
    this.#browser = await puppeteer.launch({
      ...PUPPETEER_CONSTANTS.DEFAULT_BROWSER_OPTIONS,
      ...options,
    });
  };

  static createNewPage = async () => {
    this.#page = await this.#browser.newPage();
  };

  static setDefaultTimeout = async () => {
    this.#page.setDefaultTimeout(envs.TEST_TIMEOUT);
  };

  static defineDeviceDimensions = async ({ viewport }) => {
    if (!viewport && typeof viewport === 'object') return;
    JSON.stringify(viewport) ===
    JSON.stringify(PUPPETEER_CONSTANTS.VIEWPORT.DESKTOP)
      ? await this.#page.setViewport(viewport)
      : await this.#page.emulate(KnownDevices['iPhone 14']);
  };

  static closeBrowserConnection = async () => {
    await this.#browser.close();
  };

  static setRequestInterception = async () => {
    await this.#page.setRequestInterception(true);
    /*
    This first handler will succeed in calling request.continue because the request interception has never been resolved.
    */
    this.#page.on('request', (interceptedRequest) => {
      if (
        this.#page.isClosed() ||
        interceptedRequest.isInterceptResolutionHandled()
      )
        return;
      else if (interceptedRequest.resourceType() === 'image') {
        interceptedRequest.abort();
      } else {
        interceptedRequest.continue();
      }
    });
    /*
    This second handler will return before calling request.abort because request.continue was already
    called by the first handler.
    */
    this.#page.on('request', (interceptedRequest) => {
      if (interceptedRequest.isInterceptResolutionHandled()) return;
      interceptedRequest.abort();
    });
  };

  static navigateToUrl = async (url) => {
    await this.#page.goto(url);
  };
}

export default PuppeteerManager;
