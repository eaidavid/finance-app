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

  test "compares with last month up to the same day, not the whole month" do
    create_transaction(account: @checking, date: Date.new(2026, 10, 5), amount: -5000, category: @salary)
    create_transaction(account: @checking, date: Date.new(2026, 10, 25), amount: 4000, category: @rent)
    create_transaction(account: @checking, date: Date.new(2026, 11, 5), amount: -5000, category: @salary)
    create_transaction(account: @checking, date: Date.new(2026, 11, 10), amount: 1000, category: @rent)

    summary = SavingsSummary.new(@family, today: Date.current)

    assert_equal Date.new(2026, 10, 20), summary.previous_period_to_date.end_date
    assert_equal 5000, summary.previous_saved.amount
    assert_equal(-1000, summary.change_vs_previous.amount)
  end

  test "suggests a 10% cut in last month's largest spending category" do
    create_transaction(account: @checking, date: Date.new(2026, 10, 3), amount: 800, category: @dining)
    create_transaction(account: @checking, date: Date.new(2026, 10, 4), amount: 300, category: @rent)

    tip = SavingsSummary.new(@family, today: Date.current).tip

    assert_equal @dining, tip.category
    assert_equal 800, tip.spent.amount
    assert_equal 80, tip.monthly_saving.amount
  end

  test "offers no tip when nothing was spent last month" do
    assert_nil SavingsSummary.new(@family, today: Date.current).tip
  end

  test "counts the days left until the end of the calendar month" do
    assert_equal 10, SavingsSummary.new(@family, today: Date.current).days_left_in_month
  end
end
