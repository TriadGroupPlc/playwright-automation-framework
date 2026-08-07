Feature: Non-functional

  # Regression tripwire, not a benchmark. Catches a catastrophic slowdown such
  # as a broken deploy. Use the Artillery load test for real numbers.
  Scenario: Login page does not hang or fail to load
    When I load the login page
    Then it should load within 10 seconds
