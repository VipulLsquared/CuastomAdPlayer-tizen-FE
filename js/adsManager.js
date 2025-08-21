var adsManager = function (props, ad_loader) {
  var self = this;
  self.adLoader = ad_loader;
  self.type = props.Type;
  self.media = props.MediaFile;
  self.tracking = props.Tracking;
  self.duration = props.Duration;
  self.adSequence = props.AdSequence
  self.clickTrough = props.ClickThrough;
  self.skip = props.Skipable;
  self.skipOffset = props.SkipOffset;
  self.eventTracker = {};
  self.skipable = props.Skipable;
  self.skipOffset = props.SkipOffset;
  self.skipAdTimer;

  self.loadAdContent = function () {
    console.log("Ad Sequence : " + self.adSequence)
    console.log("Media source: " + self.media)
    adPlayer.src = self.media;
    adPlayer.load();
    adPlayer.addEventListener("canplay", self.play())
    adPlayer.removeEventListener("canplay", self.play())
  }

  self.updateAdManager = function (prop) {
    self.type = prop.Type;
    self.media = prop.MediaFile;
    self.tracking = prop.Tracking;
    self.duration = prop.Duration;
    self.adSequence = prop.AdSequence
    self.clickTrough = prop.ClickThrough;
    self.skip = prop.Skipable;
    self.skipOffset = prop.SkipOffset;
    self.eventTracker = {}
    console.log("Ad Sequence : " + self.adSequence)
    console.log("Media source: " + self.media)
    self.loadAdContent()
  }

  self.play = function () {
    if (!self.eventTracker.start) {
      adPlayer.play();
    }
    if (self.skipable) {
      self.skipAd()
    }
    setBadge("Ad")
    self.show();
    self.registerAdStarted()
    self.registerAdEnded()
  }

  self.pause = function () {
    adPlayer.pause()
  }

  self.show = function () {
    adPlayer.classList.add("show")
    adPlayer.classList.remove("hide")
  }

  self.hide = function () {
    adPlayer.classList.add("hide")
    adPlayer.classList.remove("show")
  }

  self.registerAdStarted = function () {
    adPlayer.addEventListener('play', function (event) {
      self.registerAdPaused() // add play listener 
      self.removeAdStarted() // remove  play listener
      self.registerAdTimeUpdate()
      if (!self.eventTracker.start) {
        self.eventTracker["start"] = true
        self.trackAdEvent("start")
        self.registerAdEnded()
      } else if (!self.eventTracker.resume && self.eventTracker.pause) {
        self.eventTracker["resume"] = true
        self.trackAdEvent("resume")
      }
    }, false)
  }

  self.removeAdStarted = function () {
    adPlayer.removeEventListener('play', self.registerAdStarted, false)
  }

  self.registerAdPaused = function () {
    adPlayer.addEventListener('pause', function (event) {
      self.removeAdPaused() // remove pause listener
      self.registerAdStarted() // add play listener
      if (self.eventTracker.resume) {
        self.eventTracker["resume"] = false
      }
      self.trackAdEvent(event.type)
    }, false)
  }

  self.removeAdPaused = function () {
    adPlayer.removeEventListener('pause', self.registerAdPaused, false)
  }

  self.skipAd = function () {
    console.log(self.skipOffset)
    if (self.skipAdTimer) {
      clearTimeout(self.skipAdTimer)
      self.skipAdTimer = null;
      self.skipAdTimer = undefined;
    }
    adSkip.addEventListener('click', function () {
      if (self.skipAdTimer) {
        self.trackAdEvent('skip')
        self.adComplete()
      }
    })
    self.skipAdTimer = setTimeout(function () {
      adSkip.classList.add("show")
      adSkip.classList.remove("hide")
    }, self.skipOffset);


  }

  self.registerAdEnded = function () {
    adPlayer.addEventListener('ended', function (event) {
      if (!self.eventTracker.complete && self.eventTracker.start) {
        self.eventTracker['complete'] = true;
        self.trackAdEvent("complete");
        self.adComplete();
      }
    }, false)
  }

  self.removeAdEnded = function () {
    adPlayer.removeEventListener('ended', self.registerAdEnded, false)
  }

  self.adComplete = function () {
    self.adLoader.adCompleted = true;
    self.removeAdEnded();
    self.removeAdTimeUpdate();
    adPlayer.src = "";
    adSkip.classList.add("hide")
    adSkip.classList.remove("show")
    adPlayer.load();
    self.adLoader.playNextAdInSequence();
  }

  self.registerAdTimeUpdate = function () {
    adPlayer.addEventListener('timeupdate', function (event) {
      var p = adPlayer.currentTime / adPlayer.duration;

      if (p > 0.25 && !self.eventTracker.q1) {
        self.eventTracker["q1"] = true;
        self.trackAdEvent("firstQuartile");
      }
      else if (p > 0.50 && !self.eventTracker.q2) {
        self.eventTracker["q2"] = true;
        self.trackAdEvent("midpoint");
      }
      else if (p > 0.75 && !self.eventTracker.q3) {
        self.eventTracker["q3"] = true;
        self.trackAdEvent("thirdQuartile");
      }
    }, false)
  }

  self.removeAdTimeUpdate = function (cb) {
    adPlayer.removeEventListener('timeupdate', self.registerAdTimeUpdate, false);
  }

  self.trackAdEvent = function (event) {
    self.tracking.forEach(function (tracking_event) {
      if (tracking_event._attributes.event == event) {
        log(event)
      }
    });
  }

}
