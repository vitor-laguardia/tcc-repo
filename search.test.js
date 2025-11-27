import SearchModal from '../components/SearchModal';
import SearchPage from '../pages/Search';
import PuppeteerManager from '../service/PuppeteerManager';
import Header from '../components/Header';
import { envs } from '../config/envs';
import { TEST_CONSTANTS } from '../object-repository/test-data/constants';
import Init from './Init';

// page instance variables
let searchPage;

// components instance variables
let header;
let searchModal;

// elements variables
let headerElement;
let regularProductPrices;
let saleProductPrices;

//value variables
const eventDataContainer = { data: null };
let regularProductIndex;
let saleProductIndex;

describe(`${envs.DEVICE_TYPE} Search Test`, () => {
  beforeAll(async () => {
    const init = new Init();
    await init.testSetup();
    header = new Header(PuppeteerManager.page);
    headerElement = await header.getHeaderElement();
    searchPage = new SearchPage(PuppeteerManager.page);
    searchModal = new SearchModal(PuppeteerManager.page);
    await searchPage.setupSearchResultsListener(eventDataContainer);
    const eventName = await searchPage.getSearchResultsEventName();
    await searchPage.registerSearchResultsHandler(eventName);
  }, 60000);

  afterAll(async () => {
    await PuppeteerManager.closeBrowserConnection();
  });

  TEST_CONSTANTS.IS_MOBILE &&
    it('Clicks in the search button and verifies if the modal opens', async () => {
      await headerElement.searchButton.click();
      const searchModalContainer = await searchModal.getContainer();
      expect(searchModalContainer).toBeTruthy();
    });

  it("Triggers search by typing 'e2e'", async () => {
    await searchModal.typeInSearchInput('e2e');
    await searchModal.triggerSearch();
    expect(searchPage.page.url()).toMatch(TEST_CONSTANTS.SEARCH_PAGE_E2E_REGEX);
  });

  it('Verify if the price of the first regular product is correct', async () => {
    regularProductIndex = eventDataContainer.data.results.findIndex(
      (product) => !product.compare_at_price
    );
    regularProductPrices = await searchPage.getProductPricesByPosition(
      regularProductIndex + 1
    );
    const price = await searchPage.getElementProperty(
      regularProductPrices.price,
      'value'
    );
    const shopifyProductPrice = Number(
      eventDataContainer.data.results[regularProductIndex].price
    );
    expect(Number(price)).toBe(shopifyProductPrice);
  });

  it('Verify if the HTML price of the first regular product is correct', async () => {
    expect(
      await searchPage.isElementInvisible(regularProductPrices.price)
    ).toBe(false);
    expect(regularProductPrices.compareAtPrice).toBeNull();
  });

  it('Verify if the sale price of the first sale product is correct', async () => {
    saleProductIndex = eventDataContainer.data.results.findIndex(
      (product) => product.compare_at_price
    );
    saleProductPrices = await searchPage.getProductPricesByPosition(
      saleProductIndex + 1
    );
    const price = await searchPage.getElementProperty(
      saleProductPrices.price,
      'value'
    );
    const compareAtPrice = await searchPage.getElementProperty(
      saleProductPrices.compareAtPrice,
      'value'
    );
    const shopifyProductPrice = Number(
      eventDataContainer.data.results[saleProductIndex].price
    );
    const shopifyProductSalePrice = Number(
      eventDataContainer.data.results[saleProductIndex].compare_at_price
    );
    expect(Number(price)).toBe(shopifyProductPrice);
    expect(Number(compareAtPrice)).toBe(shopifyProductSalePrice);
    expect(Number(price) < Number(compareAtPrice)).toBe(true);
  });

  it('Verify if the HTML sale price of the first sale product is correct', async () => {
    expect(await searchPage.isElementInvisible(saleProductPrices.price)).toBe(
      false
    );
    expect(await saleProductPrices.compareAtPrice.isVisible()).toBe(true);
  });

  it('Verify if search message is appearing', async () => {
    const searchMessage = await searchPage.getSearchMessage();
    expect(searchMessage).toBeTruthy();
  });

  it('Verify if the link of the first sale product is functional', async () => {
    await searchPage.clickInProductLinkByPosition(2);
    expect(searchPage.page.url()).toMatch(
      TEST_CONSTANTS.PRODUCTS_PAGE_URL_REGEX
    );
    await searchPage.page.goBack();
    expect(searchPage.page.url()).toMatch(TEST_CONSTANTS.SEARCH_PAGE_E2E_REGEX);
  });

  it('Validate the text displaying the result quantity', async () => {
    const resultQuantity = await searchPage.getResultQuantity();
    expect(resultQuantity).toBeTruthy();
  });

  it('Click in load more button and verify if the pagination has changed', async () => {
    await searchPage.loadMore();
    expect(searchPage.page.url()).toMatch(
      TEST_CONSTANTS.SEARCH_PAGE_AFTER_LOAD_MORE_REGEX
    );
  });

  it('Verify if we have 48 products', async () => {
    const results = await searchPage.getResultsQuantity();
    expect(results).toHaveLength(48);
  });

  it('Verify if the price of first regular product after pagination is correct', async () => {
    regularProductIndex = eventDataContainer.data.results.findIndex(
      (product, index) =>
        index >= eventDataContainer.data.productsPerPage &&
        !product.compare_at_price
    );
    regularProductPrices = await searchPage.getProductPricesByPosition(
      regularProductIndex + 1
    );

    const price = await searchPage.getElementProperty(
      regularProductPrices.price,
      'value'
    );
    const shopifyProductPrice = Number(
      eventDataContainer.data.results[regularProductIndex].price
    );
    expect(Number(price)).toBe(shopifyProductPrice);
  });

  it('Verify if the HTML price of first regular product after pagination is correct', async () => {
    expect(
      await searchPage.isElementInvisible(regularProductPrices.price)
    ).toBe(false);
    expect(regularProductPrices.compareAtPrice).toBeNull();
  });

  it('Verify if the price of first sale product after pagination is correct', async () => {
    saleProductIndex = eventDataContainer.data.results.findIndex(
      (product, index) =>
        index >= eventDataContainer.data.productsPerPage &&
        product.compare_at_price
    );
    saleProductPrices = await searchPage.getProductPricesByPosition(
      saleProductIndex + 1
    );
    const price = await searchPage.getElementProperty(
      saleProductPrices.price,
      'value'
    );
    const compareAtPrice = await searchPage.getElementProperty(
      saleProductPrices.compareAtPrice,
      'value'
    );
    const shopifyProductPrice = Number(
      eventDataContainer.data.results[saleProductIndex].price
    );
    const shopifyProductSalePrice = Number(
      eventDataContainer.data.results[saleProductIndex].compare_at_price
    );
    expect(Number(price)).toBe(shopifyProductPrice);
    expect(Number(compareAtPrice)).toBe(shopifyProductSalePrice);
    expect(Number(price) < Number(compareAtPrice)).toBe(true);
  });

  it('Verify if the HTML price of first sale product after pagination is correct', async () => {
    expect(await searchPage.isElementInvisible(saleProductPrices.price)).toBe(
      false
    );
    expect(await saleProductPrices.compareAtPrice.isVisible()).toBe(true);
  });

  it('Clear search field and verify if suggested products is appearing', async () => {
    await searchPage.clearSearchField();
    expect(await searchPage.getSuggestedProducts()).toBeTruthy();
  });

  it('Checks if trending searchs is appearing', async () => {
    expect(await searchPage.getTrendingSearchs()).toBeTruthy();
  });

  it('Click on the first link of the trending searches component', async () => {
    await searchPage.clickInTrendingSearchsLink();
    expect(searchPage.page.url()).toMatch(
      TEST_CONSTANTS.SEARCH_PAGE_DRESS_REGEX
    );
  });

  it('Clear search field and click on the first product of the suggested products component', async () => {
    await searchPage.clearSearchField();
    await searchPage.clickInSuggestedProductsLink();
    expect(searchPage.page.url()).toMatch(
      TEST_CONSTANTS.PRODUCTS_PAGE_URL_REGEX
    );
    await searchPage.page.goBack();
  });

  it('Search for "shoes" in search page input', async () => {
    await searchPage.fillSearchPageInput('shoes');
    await searchPage.triggerSearch();
    expect(searchPage.page.url()).toMatch(
      TEST_CONSTANTS.SEARCH_PAGE_SHOES_REGEX
    );
  });

  it('Test the suggested products component within search modal', async () => {
    if (envs.DEVICE_TYPE === 'MOBILE') await headerElement.searchButton.click();
    await searchModal.typeInSearchInput('dress');
    await searchModal.clickInSuggestedProductsLink();
    expect(searchPage.page.url()).toMatch(
      TEST_CONSTANTS.PRODUCTS_PAGE_URL_REGEX
    );
  });
});
