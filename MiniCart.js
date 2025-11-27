import Page from '../helpers/Page';
import { MINI_CART_SELECTORS } from '../object-repository/selectors/miniCart';

export default class MiniCart extends Page {
  #items;
  #itemsPrices;

  constructor(page) {
    super(page);
    this.#items = new Map();
    this.#itemsPrices = new Map();
  }

  getBackdrop = async () => {
    return this.getElement(MINI_CART_SELECTORS.BACKDROP);
  };

  getIconBubbleCounter = async () => {
    return this.page.$(MINI_CART_SELECTORS.ICON_BUBBLE_COUNTER);
  };

  getHeader = async () => {
    return this.getElement(MINI_CART_SELECTORS.HEADER);
  };

  getCloseButton = async () => {
    return this.getElement(MINI_CART_SELECTORS.CLOSE_BUTTON);
  };

  getContinueButton = async () => {
    return this.getElement(MINI_CART_SELECTORS.CONTINUE_BUTTON, {
      useElementHandle: true,
    });
  };

  getViewBagButton = async () => {
    return this.getElement(MINI_CART_SELECTORS.VIEW_BAG_BUTTON, {
      useElementHandle: true,
    });
  };

  getItemsContainer = async () => {
    return this.page.$(MINI_CART_SELECTORS.ITEMS_CONTAINER);
  };

  getEmptyMinicartMessage = async () => {
    return this.getElement(MINI_CART_SELECTORS.EMPTY_MESSAGE);
  };

  getPriceSummaryDiv = async () => {
    const [total, discount, subtotal] = await Promise.all([
      this.getElement(MINI_CART_SELECTORS.PRICE_DETAILS_DIV.TOTAL, {
        useElementHandle: true,
      }),
      this.getElement(MINI_CART_SELECTORS.PRICE_DETAILS_DIV.DISCOUNT, {
        useElementHandle: true,
      }),
      this.getElement(MINI_CART_SELECTORS.PRICE_DETAILS_DIV.SUBTOTAL, {
        useElementHandle: true,
      }),
    ]);

    return {
      total,
      discount,
      subtotal,
    };
  };

  #setItemsPricesByPosition = async (position) => {
    const item = await this.getItemByPosition(position);

    const [price, compareAtPrice] = await Promise.all([
      item.price.evaluate(($item) => $item.dataset.testPrice),
      item.compareAtPrice?.evaluate(
        ($item) => $item.dataset.testCompare_at_price
      ),
    ]);

    // check if we have more than one quantity of the same item
    const counter = await this.getElementProperty(item.counter, 'value');

    this.#itemsPrices.set(position, {
      price: Number(price),
      compareAtPrice: Number(compareAtPrice),
      quantity: Number(counter),
    });
  };

  getItemsPricesByPosition = async (position) => {
    if (!position) return;

    const itemPrices = this.#itemsPrices.get(position);
    if (itemPrices) return itemPrices;

    await this.#setItemsPricesByPosition(position);
    return this.#itemsPrices.get(position);
  };

  getItemByPosition = async (position) => {
    if (!position) return;

    const item = this.#items.get(position);
    if (item) return item;

    await this.#setItemByPosition(position);
    return this.#items.get(position);
  };

  #setItemByPosition = async (position) => {
    if (!position) return;

    const {
      CONTAINER,
      LINK,
      COMPARE_AT_PRICE,
      PRICE,
      INCREASE_BUTTON,
      COUNTER,
      DECREASE_BUTTON,
      REMOVE_BUTTON,
    } = MINI_CART_SELECTORS.ITEM(position);

    const [
      container,
      link,
      price,
      compareAtPrice,
      increaseButton,
      counter,
      decreaseButton,
      removeButton,
    ] = await Promise.all([
      this.getElement(CONTAINER, { useElementHandle: true }),
      this.getElement(LINK),
      this.getElement(PRICE, { useElementHandle: true }),
      this.getElement(COMPARE_AT_PRICE, { useElementHandle: true }),
      this.getElement(INCREASE_BUTTON),
      this.getElement(COUNTER),
      this.getElement(DECREASE_BUTTON),
      this.getElement(REMOVE_BUTTON),
    ]);

    const item = {
      container,
      link,
      price,
      compareAtPrice,
      increaseButton,
      counter,
      decreaseButton,
      removeButton,
    };

    this.#items.set(position, item);
  };

  backdropClick = async () => {
    await this.clickAtRelativePosition({
      xLengthPercentage: 0.5,
      yLengthPercentage: 0.5,
      xOffset: 0,
      yOffset: 150,
    });
  };

  get subtotal() {
    let counter = 0;
    for (const { price, quantity } of this.#itemsPrices.values()) {
      counter += price * quantity;
    }
    return counter;
  }

  get total() {
    let counter = 0;
    for (const { compareAtPrice, quantity } of this.#itemsPrices.values()) {
      counter += compareAtPrice * quantity;
    }
    return counter;
  }

  get discount() {
    return this.total - this.subtotal;
  }

  getPriceSummary = async (priceSummaryDiv) => {
    if (!priceSummaryDiv) return;

    const [total, discount, subtotal] = await Promise.all([
      priceSummaryDiv.total?.evaluate(($total) =>
        Number($total.dataset.testTotal)
      ),
      priceSummaryDiv.discount?.evaluate(($discount) =>
        Number($discount.dataset.testDiscount)
      ),
      priceSummaryDiv.subtotal.evaluate(($subtotal) => {
        return Number($subtotal.dataset.testSubtotal);
      }),
    ]);

    return {
      total,
      discount,
      subtotal,
    };
  };

  waitForCardUpdate = async () => {
    await this.page.waitForResponse(async (response) => {
      if (!response.url().includes('?section_id=cart-json')) {
        return;
      }
      return response;
    });
  };

  // Operation: 'add', 'subtract', 'remove'
  updateItemQuantityByPosition = async (itemPosition, operation) => {
    if (!itemPosition || !operation) return;

    const item = this.#items.get(itemPosition);
    const operationButtonClick = {
      add: async () => {
        try {
          item.increaseButton.setTimeout(3000).click();
        } catch (error) {
          await item.increaseButton.click(); // if operation fails in pipeline, try again
        }
      },
      subtract: async () => item.decreaseButton.click(),
      remove: async () => item.removeButton.click(),
    };

    if (typeof operationButtonClick[operation] !== 'function') return;

    await Promise.all([
      operationButtonClick[operation](),
      this.waitForCardUpdate(),
    ]);

    this.updateQuantityInItemsPrices(itemPosition, operation);
  };

  updateQuantityInItemsPrices = (itemPosition, operation) => {
    const itemPrice = this.#itemsPrices.get(itemPosition);

    const updatedQuantityByOperation = {
      add: itemPrice.quantity + 1,
      subtract: itemPrice.quantity - 1,
      remove: 0,
    };

    if (updatedQuantityByOperation[operation] === 0)
      this.removeItemsByPosition(itemPosition);
    else
      this.#itemsPrices.set(itemPosition, {
        ...itemPrice,
        quantity: updatedQuantityByOperation[operation],
      });
  };

  removeItemsByPosition = (itemPosition) => {
    this.#items.delete(itemPosition);
    this.#itemsPrices.delete(itemPosition);
  };

  clickInContinueShopping = async () => {
    await Promise.all([
      this.page.waitForNavigation(),
      this.page.locator(MINI_CART_SELECTORS.CONTINUE_SHOPPING_LINK).click(),
    ]);
  };

  clickInCheckoutButton = async () => {
    await Promise.all([
      this.page.waitForNavigation(),
      this.page.locator(MINI_CART_SELECTORS.CONTINUE_BUTTON).click(),
    ]);
  };
}
