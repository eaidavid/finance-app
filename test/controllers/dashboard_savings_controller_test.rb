require "test_helper"

class DashboardSavingsControllerTest < ActionDispatch::IntegrationTest
  setup do
    sign_in users(:family_admin)
  end

  test "renders the savings overview inside its frame" do
    get dashboard_savings_path

    assert_response :success
    assert_select "turbo-frame#savings_overview section[aria-labelledby='savings-overview-title']"
  end

  test "the dashboard loads the overview lazily instead of computing it inline" do
    get root_path

    assert_response :success
    assert_select "turbo-frame#savings_overview[src='#{dashboard_savings_path}']"
  end
end
