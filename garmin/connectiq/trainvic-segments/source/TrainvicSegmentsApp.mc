using Toybox.Application;
using Toybox.Communications;
using Toybox.Graphics;
using Toybox.Lang;
using Toybox.Math;
using Toybox.PersistedContent;
using Toybox.Position;
using Toybox.System;
using Toybox.Timer;
using Toybox.WatchUi;

module Trainvic {

  const API_BASE_URL = "http://192.168.1.100:3000/api/garmin/segments";
  const API_TOKEN = "";
  const REFRESH_MS = 120000;
  const MATCH_RADIUS_METERS = 85.0;

  class TrainvicSegmentsApp extends Application.AppBase {
    function initialize() {
      AppBase.initialize();
    }

    function getInitialView() {
      return [ new TrainvicSegmentsField() ];
    }
  }

  class TrainvicSegmentsField extends WatchUi.DataField {
    var _segments = [];
    var _status = "";
    var _activeSegment = null;
    var _refreshTimer = null;

    function initialize() {
      DataField.initialize();
      _status = Rez.Strings.Loading;
    }

    function onShow() {
      refreshSegments();
      _refreshTimer = new Timer.Timer();
      _refreshTimer.start(method(:refreshSegments), REFRESH_MS, true);
    }

    function onHide() {
      if (_refreshTimer != null) {
        _refreshTimer.stop();
      }
    }

    function refreshSegments() as Void {
      var url = API_BASE_URL;
      if (API_TOKEN != null && API_TOKEN.length() > 0) {
        url = url + "?token=" + API_TOKEN;
      }

      var options = {
        :responseType => Communications.HTTP_RESPONSE_CONTENT_TYPE_JSON
      };
      Communications.makeWebRequest(url, {}, options, method(:onSegmentsResponse));
    }

    function onSegmentsResponse(
      statusCode as Lang.Number,
      payload as Null or Lang.Dictionary or Lang.String or PersistedContent.Iterator
    ) as Void {
      if (statusCode < 200 || statusCode > 299 || payload == null) {
        _status = "Sync err";
        return;
      }

      var data = payload;
      var segmentsRaw = data["segments"];
      if (!(segmentsRaw instanceof Array)) {
        _status = "No data";
        return;
      }

      _segments = [];
      for (var i = 0; i < segmentsRaw.size(); i += 1) {
        var item = segmentsRaw[i];
        if (!(item instanceof Dictionary)) {
          continue;
        }
        var start = item["start"];
        var ending = item["end"];
        if (!(start instanceof Dictionary) || !(ending instanceof Dictionary)) {
          continue;
        }
        _segments.add(item);
      }

      _status = "OK " + _segments.size().format("%d");
    }

    function onUpdate(dc) {
      dc.clear();

      var posInfo = Position.getInfo();
      if (posInfo == null || posInfo.position == null) {
        drawScreen(dc, Rez.Strings.NoSegment, "-", "-");
        return;
      }

      var coord = posInfo.position.toDegrees();
      var lat = coord[0];
      var lon = coord[1];

      if (_segments.size() == 0) {
        drawScreen(dc, Rez.Strings.NoSegment, "Sin segmentos", _status);
        return;
      }

      var nearest = findNearestStart(lat, lon);
      if (nearest == null) {
        drawScreen(dc, Rez.Strings.NoSegment, "Sin candidato", _status);
        return;
      }

      var nearestSegment = nearest[0];
      var startDistance = nearest[1];
      var active = _activeSegment;

      if (active == null && startDistance <= MATCH_RADIUS_METERS) {
        _activeSegment = nearestSegment;
        active = nearestSegment;
      }

      if (active != null) {
        var endPoint = active["end"];
        var endDistance = haversineMeters(
          lat,
          lon,
          endPoint["lat"].toFloat(),
          endPoint["lon"].toFloat()
        );
        if (endDistance <= MATCH_RADIUS_METERS) {
          _activeSegment = null;
          drawScreen(dc, "Segmento", "Completado", "END");
          return;
        }

        var label = active["name"];
        var best = formatSeconds(active["bestDurationSeconds"]);
        drawScreen(dc, Rez.Strings.SegmentLive, label, "END " + endDistance.format("%.0f") + "m  PB " + best);
        return;
      }

      var name = nearestSegment["name"];
      var suffix = "INI " + startDistance.format("%.0f") + "m";
      drawScreen(dc, Rez.Strings.SegmentNear, name, suffix);
    }

    function drawScreen(dc, header, title, footer) as Void {
      var w = dc.getWidth();
      dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
      dc.drawText(w / 2, 4, Graphics.FONT_XTINY, header, Graphics.TEXT_JUSTIFY_CENTER);
      dc.drawText(w / 2, 22, Graphics.FONT_SMALL, title, Graphics.TEXT_JUSTIFY_CENTER);
      dc.drawText(w / 2, 44, Graphics.FONT_XTINY, footer, Graphics.TEXT_JUSTIFY_CENTER);
    }

    function findNearestStart(lat, lon) {
      var nearestSegment = null;
      var nearestDistance = 999999.0;

      for (var i = 0; i < _segments.size(); i += 1) {
        var segment = _segments[i];
        var startPoint = segment["start"];
        var distance = haversineMeters(
          lat,
          lon,
          startPoint["lat"].toFloat(),
          startPoint["lon"].toFloat()
        );
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestSegment = segment;
        }
      }

      if (nearestSegment == null) {
        return null;
      }

      return [nearestSegment, nearestDistance];
    }

    function haversineMeters(lat1, lon1, lat2, lon2) {
      var r = 6371000.0;
      var dLat = (lat2 - lat1) * (Math.PI / 180.0);
      var dLon = (lon2 - lon1) * (Math.PI / 180.0);
      var a =
        Math.sin(dLat / 2.0) * Math.sin(dLat / 2.0) +
        Math.cos(lat1 * (Math.PI / 180.0)) *
        Math.cos(lat2 * (Math.PI / 180.0)) *
        Math.sin(dLon / 2.0) *
        Math.sin(dLon / 2.0);
      var c = 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
      return r * c;
    }

    function formatSeconds(value) {
      if (value == null) {
        return "--";
      }
      var n = value.toNumber();
      if (n <= 0) {
        return "--";
      }
      var total = n.toNumber();
      var mins = total / 60;
      var secs = total % 60;
      return mins.format("%d") + ":" + secs.format("%02d");
    }
  }
}
