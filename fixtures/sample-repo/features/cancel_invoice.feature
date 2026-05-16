Feature: Cancel subscription invoice safety

  Scenario: Invoice is not created after cancellation
    Given an active recurring subscription
    When the customer cancels the subscription
    Then a recurring invoice should not be created
