Feature: Login

  Scenario Outline: Successful login with valid credentials
    Given I am on the "login page"
    When I log in with username "<username>" and password "<password>"
    Then I should be redirected to the inventory page

    Examples:
      | username      | password     |
      | standard_user | secret_sauce |

  Scenario Outline: Login fails with invalid credentials
    Given I am on the "login page"
    When I log in with username "<username>" and password "<password>"
    Then I should see an error message

    Examples:
      | username        | password       |
      | invalid_user    | wrong_password |
      | locked_out_user | secret_sauce   |
      |                 | secret_sauce   |
      | standard_user   |                |
      | standard_user   | wrong_password |
