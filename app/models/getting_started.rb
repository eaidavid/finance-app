# The first steps that turn an empty household into one the app can coach:
# accounts, recent transactions, a budget and a savings goal.
class GettingStarted
  Step = Data.define(:key, :done, :path)

  def initialize(family, routes: Rails.application.routes.url_helpers)
    @family = family
    @routes = routes
  end

  def steps
    @steps ||= [
      Step.new(key: :account, done: @family.accounts.visible.exists?, path: @routes.new_account_path),
      Step.new(key: :transactions, done: recent_transactions?, path: @routes.new_import_path),
      Step.new(key: :budget, done: budget_set?, path: @routes.budgets_path),
      Step.new(key: :goal, done: @family.goals.exists?, path: @routes.new_goal_path)
    ]
  end

  def completed_count
    steps.count(&:done)
  end

  def complete?
    steps.all?(&:done)
  end

  def next_step
    steps.find { |step| !step.done }
  end

  private
    def recent_transactions?
      @family.entries.where(entryable_type: "Transaction").where(date: 30.days.ago.to_date..).exists?
    end

    def budget_set?
      @family.budgets.where.not(budgeted_spending: [ nil, 0 ]).exists?
    end
end
