import {Page, Locator } from '@playwright/test';

export class InventoryPage {
    readonly page: Page;
    readonly pageTitle: Locator;
    readonly cartBadge: Locator;

    constructor(page: Page) {
        this.page = page;
        this.pageTitle = page.locator('.title');
        this.cartBadge = page.locator('.shopping_cart_badge');
        
    }

    async addItemToCart(itemName: string) {
        await this.page.locator('.inventory_item', { hasText: itemName }).getByRole('button', { name: 'Add to cart' }).click();
    }

    async removeItemFromCart(itemName: string) {
  await this.page.locator('.inventory_item', { hasText: itemName }).getByRole('button', { name: 'Remove' }).click();
}
}