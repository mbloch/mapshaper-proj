var assert = require('assert'),
    api = require('../'),
    helpers = require('./helpers');

// Expected values are from PROJ 9.9
describe('Datum transformations', function () {
  var ed50 = '+proj=longlat +ellps=intl +towgs84=-87,-98,-121';
  var wgs84 = '+proj=longlat +datum=WGS84';
  var p = [2.35, 48.85];
  var shifted = [261457.6971, 6249293.0068];
  var unshifted = [261600.8034, 6249447.7528];

  function transform(src, dest, xy) {
    var p2 = xy.concat();
    api.pj_transform_point(api.pj_init(src), api.pj_init(dest), p2);
    return p2;
  }

  describe('+nadgrids=@null (Web Mercator)', function () {
    ['+init=epsg:3857', '+proj=merc +a=6378137 +b=6378137 +nadgrids=@null',
      '+proj=webmerc +datum=WGS84'].forEach(function(merc) {
      it('ED50 <-> ' + merc, function () {
        helpers.closeToPoint(transform(ed50, merc, p), shifted, 1e-3);
        helpers.closeToPoint(transform(merc, ed50, shifted), p, 1e-7);
      });

      it('no shift from WGS84 and NAD83 to ' + merc, function () {
        var expected = transform(wgs84, '+proj=merc +a=6378137 +b=6378137', p);
        helpers.closeToPoint(expected, unshifted, 1e-3);
        assert.deepEqual(transform(wgs84, merc, p), expected);
        assert.deepEqual(transform('+proj=longlat +datum=NAD83', merc, p), expected);
      });
    });

    it('Web Mercator from WKT is shifted', function () {
      var wkt = api.internal.wkt_from_proj4('+init=epsg:3857');
      var merc = api.internal.wkt_to_proj4(wkt);
      helpers.closeToPoint(transform(ed50, merc, p), shifted, 1e-3);
    });
  });

  it('no shift if a CRS has no datum', function () {
    helpers.closeToPoint(transform(ed50, '+proj=merc +a=6378137 +b=6378137', p), unshifted, 1e-3);
  });

  it('other grids cause an error', function () {
    assert.throws(function() {
      api.pj_init('+proj=longlat +ellps=clrk66 +nadgrids=conus');
    }, /not implemented/);
  });

  it('+towgs84 scale is a ratio in WKT2 output', function () {
    var defn = '+proj=longlat +ellps=intl +towgs84=-87,-98,-121,0.1,0.2,0.3,-20.4894';
    var wkt = api.internal.wkt2_from_proj4(defn);
    assert(wkt.includes('PARAMETER["X-axis rotation",0.1,ID["EPSG",8608]]'), wkt);
    assert(wkt.includes('PARAMETER["Scale difference",0.9999795106,ID["EPSG",8611]]'), wkt);
    assert(api.internal.wkt2_to_proj4(wkt).includes('+towgs84=-87,-98,-121,0.1,0.2,0.3,-20.4894'));
  });

  it('TOWGS84 parameters are numbers in WKT output', function () {
    var bng = api.internal.wkt_from_proj4('+init=epsg:27700');
    assert(bng.includes('TOWGS84[446.448,-125.157,542.06,0.1502,0.247,0.8421,-20.4894]'), bng);
    assert(api.internal.wkt_from_proj4(ed50).includes('TOWGS84[-87,-98,-121]'));
    assert(api.internal.wkt_to_proj4(api.internal.wkt_from_proj4(ed50)).includes('+towgs84=-87,-98,-121'));
  });
});
