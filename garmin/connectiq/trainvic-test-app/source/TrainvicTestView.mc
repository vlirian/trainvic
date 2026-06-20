using Toybox.WatchUi;
using Toybox.Graphics;

module TrainvicTest {
  class TrainvicTestView extends WatchUi.View {
    function initialize() {
      View.initialize();
    }

    function onUpdate(dc) {
      dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_BLACK);
      dc.clear();

      var w = dc.getWidth();
      var h = dc.getHeight();
      dc.drawText(w / 2, h / 2 - 20, Graphics.FONT_MEDIUM, "TRAINVIC", Graphics.TEXT_JUSTIFY_CENTER);
      dc.drawText(w / 2, h / 2 + 10, Graphics.FONT_LARGE, "OK", Graphics.TEXT_JUSTIFY_CENTER);
    }
  }
}
