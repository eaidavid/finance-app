# Everything the top of the dashboard shows: the balance card with its
# 30-day trend, this month's income, spending and budget use, and the most
# recent transactions the user can see.
class DashboardSummary
  RECENT_LIMIT = 5

  attr_reader :family, :user

  def initialize(family, user:)
    @family = family
    @user = user
  end

  def savings
    @savings ||= SavingsSummary.new(family)
  end

  def balance_sheet
    @balance_sheet ||= family.balance_sheet(user: user)
  end

  def net_worth
    Money.new(balance_sheet.net_worth, family.currency)
  end

  def accounts_count
    accounts.count
  end

  # Daily net worth for the last 30 days, as plain numbers for a sparkline.
  def trend_values
    balance_sheet.net_worth_series(period: Period.last_30_days).values.map { |point| point.value.respond_to?(:amount) ? point.value.amount.to_f : point.value.to_f }
  end

  # Share of this month's budget already spent (0-100+), or nil without a budget.
  def budget_percent
    budget = current_budget
    return unless budget&.budgeted_spending.to_d.positive?

    budget.percent_of_budget_spent
  end

  def recent_entries
    Entry.where(account_id: accounts.select(:id), entryable_type: "Transaction")
      .excluding_scheduled
      .reverse_chronological
      .includes(:account, entryable: :category)
      .limit(RECENT_LIMIT)
  end

  private
    def accounts
      user.accessible_accounts.visible
    end

    def current_budget
      start_date, = Budget.period_for(Date.current, family: family)
      family.budgets.where(user_id: [ nil, user.id ]).order(:user_id).find_by(start_date: start_date)
    end
end
