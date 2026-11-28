# How much of this month's income the household kept, measured against a
# savings-rate target.
#
# Figures come from IncomeStatement, so they follow the same account
# inclusion, transfer and currency rules as the rest of the dashboard.
class SavingsSummary
  TARGET_RATE = 0.20

  attr_reader :family, :period

  def initialize(family, income_statement: family.income_statement, today: Date.current)
    @family = family
    @income_statement = income_statement
    @period = Period.current_month_for(family)
    @today = today
  end

  def income
    money(income_total(period))
  end

  def expenses
    money(expense_total(period))
  end

  def saved
    money(income_total(period) - expense_total(period))
  end

  def saved_positive?
    saved.amount.positive?
  end

  # Share of income kept, as a fraction (0.25 = 25%). Nil without income,
  # where a rate would be meaningless.
  def savings_rate
    total = income_total(period)
    return if total.zero?

    ((total - expense_total(period)) / total).to_f
  end

  def target_rate
    TARGET_RATE
  end

  def target_amount
    money(income_total(period) * TARGET_RATE)
  end

  # Progress toward the target saving, clamped to 0..1 for a progress bar.
  def target_progress
    goal = income_total(period) * TARGET_RATE
    return 0.0 if goal.zero?

    ((income_total(period) - expense_total(period)) / goal).to_f.clamp(0.0, 1.0)
  end

  def target_reached?
    rate = savings_rate
    rate.present? && rate >= TARGET_RATE
  end

  def days_left_in_month
    month_end = [ period.end_date, period.start_date.end_of_month ].max
    [ (month_end - @today).to_i, 0 ].max
  end

  private
    def income_total(for_period)
      @income_statement.income_totals(period: for_period).total
    end

    def expense_total(for_period)
      @income_statement.expense_totals(period: for_period).total
    end

    def money(amount)
      Money.new(amount, family.currency)
    end
end
