# How much of this month's income the household kept, measured against a
# savings-rate target, plus the one concrete cut that would help most.
#
# Figures come from IncomeStatement, so they follow the same account
# inclusion, transfer and currency rules as the rest of the dashboard.
class SavingsSummary
  TARGET_RATE = 0.20
  TIP_CUT_RATE = 0.10

  Tip = Data.define(:category, :spent, :monthly_saving)

  attr_reader :family, :period, :previous_period

  def initialize(family, income_statement: family.income_statement, today: Date.current)
    @family = family
    @income_statement = income_statement
    @period = Period.current_month_for(family)
    @previous_period = Period.last_month_for(family)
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

  # Last month up to the same day of the month, so a half-finished month is
  # compared with the same stretch of time rather than a whole month.
  def previous_period_to_date
    @previous_period_to_date ||= begin
      elapsed = (@today - period.start_date).to_i
      end_date = [ previous_period.start_date + elapsed, previous_period.end_date ].min
      Period.new(start_date: previous_period.start_date, end_date: end_date)
    end
  end

  def previous_saved
    money(net(previous_period_to_date))
  end

  # Difference against last month at the same point; positive means more was kept.
  def change_vs_previous
    money(net(period) - net(previous_period_to_date))
  end

  def days_left_in_month
    month_end = [ period.end_date, period.start_date.end_of_month ].max
    [ (month_end - @today).to_i, 0 ].max
  end

  # Largest spending category last month (a complete month, so the figure is
  # stable), with what a 10% cut would free up each month.
  def tip
    @tip ||= begin
      top = @income_statement.expense_totals(period: previous_period).category_totals
        .reject { |ct| ct.category.subcategory? || ct.category.uncategorized? || ct.category.other_investments? }
        .max_by(&:total)

      if top && top.total.positive?
        Tip.new(category: top.category, spent: money(top.total), monthly_saving: money(top.total * TIP_CUT_RATE))
      end
    end
  end

  def empty?
    income_total(period).zero? && expense_total(period).zero? && income_total(previous_period).zero?
  end

  private
    def net(for_period)
      income_total(for_period) - expense_total(for_period)
    end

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
