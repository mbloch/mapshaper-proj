var assert = require('assert'),
    api = require('../');

describe('#5 (improper nadgrids error)', function () {
  it ('+nadgrids=@null does not cause an error', function() {
    api.pj_init('+proj=merc +a=6378137 +b=6378137 +nadgrids=@null');
  })

});
