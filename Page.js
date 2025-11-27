import getElementHandle from './getElementHandle';

export default class Page {
  #page;

  constructor(page) {
    this.#page = page;
  }

  get page() {
    return this.#page;
  }

  isElementInvisible = async (element) => {
    if (!element) return;

    return this.#page.evaluate((element) => {
      const { opacity, display } = window.getComputedStyle(element);
      return opacity === '0' || display === 'none';
    }, await getElementHandle(element));
  };

  getElementStyle = async (element, style) => {
    if (!element && typeof style !== 'string') return;

    return this.#page.evaluate(
      (element, style) => {
        return window.getComputedStyle(element)[style];
      },
      await getElementHandle(element),
      style
    );
  };

  getElementProperty = async (element, property) => {
    if (!element && typeof property !== 'string') return;

    return this.#page.evaluate(
      (element, property) => element[property],
      await getElementHandle(element),
      property
    );
  };

  getElement = async (selector, { useElementHandle = false } = {}) => {
    if (useElementHandle) return this.#page.$(selector);
    return this.#page.locator(selector);
  };

  clickAtRelativePosition = async ({
    xLengthPercentage,
    yLengthPercentage,
    xOffset = 0,
    yOffset = 0,
  }) => {
    const deviceDimensions = await this.#page.evaluate(() => {
      return {
        width: window.innerWidth,
        height: window.innerHeight,
      };
    });

    const xCoord = deviceDimensions.width * xLengthPercentage + xOffset;
    const yCoord = deviceDimensions.height * yLengthPercentage + yOffset;

    await this.#page.mouse.click(xCoord, yCoord);
  };

  // final > inicial → swipe direita
  // inicial < final → swipe esquerda
  swipeOnTouchscreen = async ({ startX, startY, endX, endY }) => {
    // Simulate initial touch
    await this.#page.touchscreen.touchStart(startX, startY);

    // Simulate swap move
    await this.#page.touchscreen.touchMove(endX, endY);

    // End swap move
    await this.#page.touchscreen.touchEnd();
  };
}
