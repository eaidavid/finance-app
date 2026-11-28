require "test_helper"

class DS::AreaTrendTest < ViewComponent::TestCase
  test "draws a line and its fill scaled between the series low and high" do
    render_inline(DS::AreaTrend.new(values: [ 10, 20, 15 ], aria_label: "Balance trend"))

    assert_selector "svg[role=img][aria-label='Balance trend'] polyline[points='0.0,66.0 150.0,4.0 300.0,35.0']"
    assert_selector "svg polygon"
  end

  test "renders nothing with fewer than two points" do
    render_inline(DS::AreaTrend.new(values: [ 10 ], aria_label: "Balance trend"))

    assert_no_selector "svg"
  end
end
