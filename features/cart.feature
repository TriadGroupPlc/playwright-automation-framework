Feature: Cart

  Scenario Outline: Add item to cart
    Given I am on the "inventory page"
    When I add "<item>" to the cart
    Then the cart badge should show "1"

    Examples:
      | item                    |
      | Sauce Labs Backpack     |
      | Sauce Labs Bike Light   |
      | Sauce Labs Bolt T-Shirt |

  Scenario Outline: Remove item from cart
    Given I am on the "inventory page"
    And "<item>" is in the cart
    When I remove "<item>" from the cart
    Then the cart badge should not be visible

    Examples:
      | item                    |
      | Sauce Labs Backpack     |
      | Sauce Labs Bike Light   |
      | Sauce Labs Bolt T-Shirt |
