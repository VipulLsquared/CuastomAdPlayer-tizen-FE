var Player = function () {
  var self = this;
  self.allAdsPlayed = false;
  self.curTime;
  self.content_eneded = false;
  self.MidRollStarted = false
  self.loadMainContent = function (contentUrl, cb) {
    console.log(contentPlayer)
    contentPlayer.src = contentUrl;
    contentPlayer.load();
    contentPlayer.addEventListener("loadstart", cb)
  }

  self.play = function () {
    setBadge("Content")
    contentPlayer.play()
    if (!self.allAdsPlayed && Object.keys(AdLoader.adJSON.VMAP).indexOf("pre-roll") != -1) {
      self.registerVideoStarted(function () {
        self.removeVideoStarted();
        self.pause();
        self.hide();
      })
    }
  }

  self.pause = function () {
    contentPlayer.pause()
  }

  self.show = function () {
    contentPlayer.classList.add("show")
    contentPlayer.classList.remove("hide")
  }

  self.hide = function () {
    contentPlayer.classList.add("hide")
    contentPlayer.classList.remove("show")
  }

  self.registerVideoStarted = function (cb) {
    contentPlayer.addEventListener('play', cb, false)
  }

  self.removeVideoStarted = function (cb) {
    contentPlayer.removeEventListener('play', cb, false)
  }

  self.registerVideoEnded = function () {
    contentPlayer.addEventListener('ended', function () {
      self.allAdsPlayed = false
      if (AdLoader.adJSON.VMAP["post-roll"].length > 0) {
        self.content_eneded = true
        AdLoader.handleVast(AdLoader.adJSON.VMAP['post-roll'][0])
        AdLoader.adJSON.VMAP['post-roll'].pop()
        self.removeVideoEnded()
        self.pause()
        self.hide()
      }
    }, false)
  }

  self.removeVideoEnded = function (cb) {
    contentPlayer.removeEventListener('ended', self.registerVideoEnded, false)
  }

  self.registerVideoTimeUpdate = function () {
    if (contentPlayer.paused && self.curTime >= AdLoader.parseTime(AdLoader.adJSON.VMAP["mid-roll"][0]._timeOffset) && (AdLoader.adJSON.VMAP["mid-roll"].length > 0)) {
      AdLoader.handleVast(AdLoader.adJSON.VMAP['mid-roll'][0])
      self.removeVideoTimeUpdate()
      AdLoader.adJSON.VMAP['mid-roll'].pop()
    }
    else {
      contentPlayer.addEventListener('timeupdate', function (event) {
        self.curTime = contentPlayer.currentTime * 1000
        if (AdLoader.adJSON.VMAP["mid-roll"].length > 0) {
          if (self.curTime >= AdLoader.parseTime(AdLoader.adJSON.VMAP["mid-roll"][0]._timeOffset)) {
            self.removeVideoTimeUpdate()
            if (!self.MidRollStarted) {
              self.MidRollStarted = true;
              AdLoader.handleVast(AdLoader.adJSON.VMAP['mid-roll'][0])
              AdLoader.adJSON.VMAP['mid-roll'].pop()
            }
            self.pause()
            self.hide()
          }
        }
      }, false)
    }
  }

  self.removeVideoTimeUpdate = function () {
    contentPlayer.removeEventListener('timeupdate', self.registerVideoTimeUpdate, false)
  }
}
