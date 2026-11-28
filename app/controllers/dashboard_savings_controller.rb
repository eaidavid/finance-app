# The dashboard's savings overview, loaded into its own frame after the page
# renders so the dashboard's own queries stay as they were.
class DashboardSavingsController < ApplicationController
  def show
    accounts = Current.user.accessible_accounts.visible
    @savings_summary = SavingsSummary.new(Current.family) if accounts.any?

    render layout: false
  end
end
