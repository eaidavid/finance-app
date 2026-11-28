require "test_helper"

class DashboardSummaryTest < ActiveSupport::TestCase
  include EntriesTestHelper

  setup do
    @family = families(:empty)
    @user = users(:empty)
    @checking = @family.accounts.create!(name: "Checking", currency: @family.currency, balance: 2500, accountable: Depository.new, owner: @user)
  end

  test "lists the newest transactions first, at most five" do
    7.times { |i| create_transaction(account: @checking, date: Date.current - i, amount: 10 + i, name: "Purchase #{i}") }

    entries = DashboardSummary.new(@family, user: @user).recent_entries.to_a

    assert_equal 5, entries.size
    assert_equal "Purchase 0", entries.first.name
  end

  test "leaves scheduled transactions out of the recent list" do
    create_transaction(account: @checking, date: Date.current + 3, amount: 50, name: "Future bill")

    assert_empty DashboardSummary.new(@family, user: @user).recent_entries
  end

  test "has no budget share without a budget this month" do
    assert_nil DashboardSummary.new(@family, user: @user).budget_percent
  end

  test "reports the balance in the family currency" do
    summary = DashboardSummary.new(@family, user: @user)

    assert_equal @family.currency, summary.net_worth.currency.iso_code
  end
end
