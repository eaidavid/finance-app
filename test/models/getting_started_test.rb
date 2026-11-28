require "test_helper"

class GettingStartedTest < ActiveSupport::TestCase
  include EntriesTestHelper

  setup do
    @family = families(:empty)
  end

  test "a new household has every step left, starting with accounts" do
    getting_started = GettingStarted.new(@family)

    assert_equal 0, getting_started.completed_count
    assert_equal :account, getting_started.next_step.key
    assert_not getting_started.complete?
  end

  test "adding an account and a recent transaction moves on to the budget" do
    account = @family.accounts.create!(name: "Checking", currency: @family.currency, balance: 100, accountable: Depository.new)
    create_transaction(account: account, date: 3.days.ago.to_date, amount: 50)

    getting_started = GettingStarted.new(@family)

    assert_equal 2, getting_started.completed_count
    assert_equal :budget, getting_started.next_step.key
  end
end
