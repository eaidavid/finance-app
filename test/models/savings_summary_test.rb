require "test_helper"

class SavingsSummaryTest < ActiveSupport::TestCase
  include EntriesTestHelper

  setup do
    @family = families(:empty)
    @salary = @family.categories.create!(name: "Salary")
    @rent = @family.categories.create!(name: "Rent")
    @dining = @family.categories.create!(name: "Dining")
    @checking = @family.accounts.create!(name: "Checking", currency: @family.currency, balance: 5000, accountable: Depository.new)

    travel_to Date.new(2026, 11, 20)
  end

  test "reports what was kept from this month's income and the savings rate" do
    create_transaction(account: @checking, date: Date.new(2026, 11, 5), amount: -5000, category: @salary)
    create_transaction(account: @checking, date: Date.new(2026, 11, 10), amount: 3500, category: @rent)

    summary = SavingsSummary.new(@family, today: Date.current)

    assert_equal 5000, summary.income.amount
    assert_equal 3500, summary.expenses.amount
    assert_equal 1500, summary.saved.amount
    assert_in_delta 0.30, summary.savings_rate, 0.0001
    assert summary.target_reached?
    assert_equal 1.0, summary.target_progress
  end

  test "progress toward the 20% target is partial when less is kept" do
    create_transaction(account: @checking, date: Date.new(2026, 11, 5), amount: -5000, category: @salary)
    create_transaction(account: @checking, date: Date.new(2026, 11, 10), amount: 4500, category: @rent)

    summary = SavingsSummary.new(@family, today: Date.current)

    assert_equal 1000, summary.target_amount.amount
    assert_in_delta 0.5, summary.target_progress, 0.0001
    assert_not summary.target_reached?
  end

  test "has no savings rate without income" do
    create_transaction(account: @checking, date: Date.new(2026, 11, 10), amount: 200, category: @dining)

    summary = SavingsSummary.new(@family, today: Date.current)

    assert_nil summary.savings_rate
    assert_equal 0.0, summary.target_progress
    assert_not summary.saved_positive?
  end

  test "counts the days left until the end of the calendar month" do
    assert_equal 10, SavingsSummary.new(@family, today: Date.current).days_left_in_month
  end
end
