# The top of the dashboard, loaded into its own frame after the page renders
# so the dashboard's own queries stay as they were.
class DashboardSummariesController < ApplicationController
  def show
    @summary = DashboardSummary.new(Current.family, user: Current.user) if Current.user.accessible_accounts.visible.any?

    render layout: false
  end
end
