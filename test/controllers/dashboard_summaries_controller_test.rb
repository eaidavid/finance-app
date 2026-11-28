require "test_helper"

class DashboardSummariesControllerTest < ActionDispatch::IntegrationTest
  setup do
    sign_in users(:family_admin)
  end

  test "renders the balance card, month summary and recent transactions in its frame" do
    get dashboard_summary_path

    assert_response :success
    assert_select "turbo-frame#dashboard_summary section[aria-labelledby='balance-title']"
    assert_select "turbo-frame#dashboard_summary section[aria-labelledby='recent-title']"
  end

  test "the dashboard loads the summary lazily instead of computing it inline" do
    get root_path

    assert_response :success
    assert_select "turbo-frame#dashboard_summary[src='#{dashboard_summary_path}']"
  end
end
