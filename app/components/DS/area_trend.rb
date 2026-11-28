# A borderless area chart for a hero card: one line over a soft fill, scaled
# between the series' own low and high so small moves stay visible. Color
# comes from a text-* class on `css` through currentColor.
class DS::AreaTrend < DesignSystemComponent
  WIDTH = 300.0
  HEIGHT = 70.0
  PAD = 4.0

  attr_reader :values, :aria_label, :css

  def initialize(values:, aria_label:, css: "w-full h-20 text-current")
    @values = values.map(&:to_f)
    @aria_label = aria_label
    @css = css
  end

  def render?
    values.size >= 2
  end

  def line_points
    points.map { |x, y| "#{x.round(1)},#{y.round(1)}" }.join(" ")
  end

  def area_points
    "0,#{HEIGHT} #{line_points} #{WIDTH},#{HEIGHT}"
  end

  def view_box
    "0 0 #{WIDTH.to_i} #{HEIGHT.to_i}"
  end

  private
    def points
      low, high = values.minmax
      range = (high - low).nonzero? || 1.0
      step = WIDTH / (values.size - 1)

      values.each_with_index.map do |value, index|
        [ index * step, HEIGHT - PAD - ((value - low) / range) * (HEIGHT - 2 * PAD) ]
      end
    end
end
