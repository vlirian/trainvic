using Toybox.Application;

module TrainvicTest {
  class TrainvicTestApp extends Application.AppBase {
    function initialize() {
      AppBase.initialize();
    }

    function getInitialView() {
      return [new TrainvicTestView()];
    }
  }
}
