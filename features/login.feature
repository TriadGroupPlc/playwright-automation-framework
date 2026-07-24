Feature: Login

  Scenario: Successful login with valid credentials
    Given I am on the login page
    When I log in with username "standard_user" and password "secret_sauce"
    Then I should be redirected to the inventory page


  Scenario: Login fails with invalid credentials
    Given I am on the login page
    When I log in with username "invalid_user" and password "wrong_password"
    Then I should see an error message