var AdLoader = function (player) {
  var self = this;
  self.videoPlayer = player;
  self.adJSON = null;
  self.adBreaks = {}; // in case of VMAP
  self.ads; // in case if VAST have more then one ads
  self.total_Ads = 0; // in case if VAST have more then one ads
  self.ad_Index = 0; // in case if VAST have more then one ads
  self.start_Ad_Sequence = 1;
  self.overlayBox = $("ad-overlay");
  self.companionBox = $("companionAd");
  self.impression = [];
  self.adCompleted = false;
  self.Linear_ad_manager;
  self.Vmap = false;
  self.VmapAdTracker = {};
  self.curVastUrl = "";

  self.loadAds = function (data) {
    self.adJSON = parseJSON(data)
    if (self.adJSON.VAST) {
      console.warn("--------------------------------------------------------Vast Loading")
      // console.log(self.adJSON)
      self.handleVast(self.adJSON)
    }
    else if (self.adJSON.VMAP) {
      self.Vmap = true;
      console.warn("---------------------------------------------------------Vmap Loading")
      // console.log(self.adJSON)
      self.handleVmapAdBreaks();
    }
  }

  self.handleVmapAdBreaks = function () {
    console.log(self.adJSON)
    if (Object.keys(self.adJSON.VMAP).indexOf("pre-roll") != -1 && self.adJSON.VMAP['pre-roll'].length > 0) {
      self.handleVast(self.adJSON.VMAP['pre-roll'][0])
      self.adJSON.VMAP['pre-roll'].pop()
    }
    else if (Object.keys(self.adJSON.VMAP).indexOf("mid-roll") != -1 && self.adJSON.VMAP['mid-roll'].length > 0) {
      if (self.Linear_ad_manager) {
        self.Linear_ad_manager.pause()
        self.Linear_ad_manager.hide()
      }
      if(!contentPlayer.paused){
        self.videoPlayer.show()
        self.videoPlayer.play()
      }
      self.videoPlayer.registerVideoTimeUpdate()
    }
    else if (Object.keys(self.adJSON.VMAP).indexOf("post-roll") != -1 && self.adJSON.VMAP['post-roll'].length > 0) {
      if (!self.videoPlayer.content_eneded) {
        if (self.adJSON.VMAP['post-roll'].length > 0) {
          if (self.Linear_ad_manager) {
            self.Linear_ad_manager.pause()
            self.Linear_ad_manager.hide()
          }
          self.videoPlayer.show()
          self.videoPlayer.play()
          self.videoPlayer.registerVideoEnded()
        }
      }
      else {
       self.adJSON.VMAP['post-roll'].pop()
      }
    }
  }

  self.handleVast = function (adData, sequence) {
    console.log(adData)
    if (!sequence) {
      sequence = 1
    }
    if (adData.VAST.Ad && adData.VAST.Ad.Wrapper) {
      console.log('VAST Wrapper detected. Fetching next tag...');
      var vastAdTagURINode = self.adJSON.VAST.WrapperVASTAdTagURI._cdata
      if (vastAdTagURINode) {
        VAST_TAG_URL = vastAdTagURINode.textContent.trim();
        self.curVastUrl = VAST_TAG_URL
        requestAd(VAST_TAG_URL, self.loadAds)
        return;
      }
    }

    if (adData.VAST.Ad && adData.VAST.Ad.length && adData.VAST.Ad.length > 0) {
      self.ads = []
      self.total_Ads = self.adJSON.VAST.Ad.length
      self.ads = self.adJSON.VAST.Ad

      self.starAdSequence(0)
    }
    else if (adData.VAST.Ad) {
      self.ads = []
      var ad = adData.VAST.Ad
      self.ads.push(ad)
      self.starAdSequence()
    }
    else {
      self.handleNoVast()
    }
  }

  self.handleNoVast = function () {
    console.log("--------------------------------------No vast resuming main video")
    if (self.adBreaks["pre-roll"] && self.adBreaks["pre-roll"].length > 0) {
      self.playNextAdInSequence()
    }
    else if (self.adBreaks["mid-roll"] && self.adBreaks["mid-roll"].length > 0) {
      self.VmapAdTracker['pre-roll'] = true
      self.videoPlayer.removeVideoTimeUpdate()

      if (self.Linear_ad_manager) {
        self.Linear_ad_manager.pause()
        self.Linear_ad_manager.hide()
      }
      self.videoPlayer.show()
      self.videoPlayer.play()
      self.playNextAdInSequence()
    }
    else if (self.adBreaks["post-roll"] && self.adBreaks["post-roll"].length > 0) {
      self.VmapAdTracker['pre-roll'] = true
      self.VmapAdTracker['mid-roll'] = true
      self.videoPlayer.removeVideoTimeUpdate()
      if (self.Linear_ad_manager) {
        self.Linear_ad_manager.pause()
        self.Linear_ad_manager.hide()
      }
      self.videoPlayer.show()
      self.videoPlayer.play()
      self.playNextAdInSequence()
    }
    else {
      self.VmapAdTracker['pre-roll'] = true
      self.VmapAdTracker['mid-roll'] = true
      self.VmapAdTracker['post-roll'] = true
      self.videoPlayer.allAdsPlayed = true
      if (self.Linear_ad_manager) {
        self.Linear_ad_manager.pause()
        self.Linear_ad_manager.hide()
      }
      self.videoPlayer.show()
      self.videoPlayer.play()
    }
  }

  self.starAdSequence = function (adIndex) {

    if (!adIndex && typeof (adIndex) !== "number") {
      console.warn("Only one Advetizement")
      self.ad_Index = 0;
    }
    else {
      console.warn("--------------------------------more then one Advetizement")
      self.ad_Index = adIndex
    }

    // console.log("rendering Ad sequence: ",self.ads[self.ad_Index]._attributes.sequence)
    var creative = []
    if (self.ads[self.ad_Index].InLine.Creatives.Creative && !self.ads[self.ad_Index].InLine.Creatives.Creative.length) {
      var _creative = self.ads[self.ad_Index].InLine.Creatives.Creative
      creative.push(_creative)
    } else {
      creative = self.ads[self.ad_Index].InLine.Creatives.Creative
    }

    if (creative.length <= 0) {
      console.log('No Content Found');
      self.videoPlayer.show()
      self.videoPlayer.play()
      return
    }

    creative.forEach(function (creative) {
      // console.log(creative)
      if (creative.NonLinearAds) {
        self.renderNonLinearAds(creative.NonLinearAds.NonLinear)
      }
      else if (creative.Linear) {
        self.renderLinearAds(creative.Linear)
      }
      else if (creative.CompanionAds) {
        self.renderCompanionAds(creative.CompanionAds.Companion)
      }

    });
  }

  self.playNextAdInSequence = function () {
    self.ad_Index += 1
    if (self.ad_Index >= self.total_Ads) {
      if (self.Vmap) {
        if (self.adJSON.VMAP['pre-roll'] && self.adJSON.VMAP['pre-roll'].length <= 0 && !self.VmapAdTracker['pre-roll']) {
          console.log("played all pre-roll")
          self.VmapAdTracker['pre-roll'] = true;
          self.videoPlayer.allAdsPlayed = true
          self.Linear_ad_manager.hide()
          self.videoPlayer.show()
          self.videoPlayer.play()
        }
        else if (self.adJSON.VMAP['mid-roll'] && self.adJSON.VMAP['mid-roll'].length <= 0 && !self.VmapAdTracker['mid-roll']) {
          console.log("played all mid-roll")
          self.VmapAdTracker['mid-roll'] = true;
          self.videoPlayer.allAdsPlayed = true
          self.Linear_ad_manager.hide()
          self.videoPlayer.show()
          self.videoPlayer.play()
        }
        else if (self.adJSON.VMAP['post-roll'] && self.adJSON.VMAP['post-roll'].length <= 0 && !self.VmapAdTracker['post-roll']) {
          console.log("played al post-roll")
          self.VmapAdTracker['post-roll'] = true
          self.videoPlayer.allAdsPlayed = true
          self.Linear_ad_manager.hide()
          self.videoPlayer.show()
        }
        else if (!self.VmapAdTracker['pre-roll'] || !self.VmapAdTracker['mid-roll'] || !self.VmapAdTracker['post-roll']) {
          self.handleVmapAdBreaks()
          return
        } else {
          console.log("all Vmap ads played")
          return;
        }
      } else {
        console.log("all ads played")
        self.Linear_ad_manager.hide()

        self.videoPlayer.allAdsPlayed = true
        self.videoPlayer.show()
        self.videoPlayer.play()
      }
      self.handleVmapAdBreaks()
      return
    } else {
      self.starAdSequence(self.ad_Index)
    }
  }

  self.renderLinearAds = function (data) {
    var bestMedia = self.bestMediaFile(data.MediaFiles.MediaFile);
    var prop = {}
    prop["Type"] = "Linear";
    prop["Duration"] = data.Duration._text;
    prop["Tracking"] = data.TrackingEvents.Tracking;
    prop["MediaFile"] = bestMedia._cdata;
    prop["AdSequence"] = self.ads[self.ad_Index]._attributes.sequence;
    if (data._attributes && data._attributes.skipoffset) {
      prop["Skipable"] = true;
      prop["SkipOffset"] = self.parseTime(data._attributes.skipoffset);
    } else {
      prop["Skipable"] = false;
      prop["SkipOffset"] = 0;
    }

    if (data.VideoClicks.ClickThrough) {
      prop["ClickThrough"] = data.VideoClicks.ClickThrough._cdata.trim();
    } else {
      prop["ClickThrough"] = null;
    }

    if (!self.Linear_ad_manager) {
      self.Linear_ad_manager = new adsManager(prop, self)
      self.Linear_ad_manager.loadAdContent();
    } else {
      self.Linear_ad_manager.updateAdManager(prop)
    }
    self.adCompleted = false;
  }

  self.bestMediaFile = function (data) {
    var bestMediaMatch = null
    var targetH = playerContainer.clientHeight
    var targetW = playerContainer.clientWidth

    data.forEach(function (mediaFile) {
      var w = mediaFile._attributes.width
      var h = mediaFile._attributes.height

      if (w <= targetW && h <= targetH) {
        if (!bestMediaMatch || (w > bestMediaMatch._attributes.width)) {
          bestMediaMatch = mediaFile
        }
      }
    })
    return bestMediaMatch
  }

  self.renderNonLinearAds = function (data) {
    // console.log(data)
    self.overlayBox.classList.remove('hide')
    self.overlayBox.classList.add('show')
    var non_liner_ad = document.createElement('div')
    non_liner_ad.classList.add("non_liner_ad")
    non_liner_ad.style.cssText = "width: 100%;height: auto;position: absolute;bottom:0;text-align: center; transition: opacity 0.4s; opacity: 1;display:none"
    var non_liner_ad_img = document.createElement('img')
    non_liner_ad_img.style.cssText = ""
    non_liner_ad_img.src = data.StaticResource._cdata.trim()
    non_liner_ad.appendChild(non_liner_ad_img)
    self.overlayBox.appendChild(non_liner_ad)
    var timeout = self.parseTime(data._attributes.minSuggestedDuration)

    self.videoPlayer.show()
    self.videoPlayer.play()

    setTimeout(function () {
      setBadge("Ad")
      non_liner_ad.style.display = "block";
      non_liner_ad.style.opacity = "1";

      setTimeout(function () {
        non_liner_ad.style.opacity = "0.3";
        setTimeout(function () {
          setBadge("Content")
          non_liner_ad.style.display = "none";
        }, 400);

        self.overlayBox.classList.remove('show')
        self.overlayBox.classList.add('hide')
      }, timeout);
    }, 100);

  }

  self.renderCompanionAds = function (data) {
    var bestCompanion = self.bestCompaniaon(data)
    console.log(bestCompanion);
    self.emptyCompanion()
    var companiaon_ad = document.createElement('div')
    companiaon_ad.classList.add("non_liner_ad")
    companiaon_ad.style.cssText = "width: 100%;height: auto;bottom:0;text-align: center; transition: opacity 0.4s; opacity: 1;"
    var companiaon_ad_img = document.createElement('img')
    companiaon_ad_img.src = bestCompanion.StaticResource._cdata.trim()
    companiaon_ad.appendChild(companiaon_ad_img)
    self.companionBox.appendChild(companiaon_ad)

  }

  self.emptyCompanion = function () {
    if (self.companionBox != "") {
      self.companionBox.innerHTML = ""
    }
  }

  self.bestCompaniaon = function (data) {
    var bestMatch = null
    var targetH = self.companionBox.clientHeight
    var targetW = self.companionBox.clientWidth
    // console.log(targetH, targetW)
    if (Array.isArray(data)) {
      data.forEach(function (companion) {
        var w = companion._attributes.width
        var h = companion._attributes.height

        if (w <= targetW && h <= targetH) {
          if (!bestMatch || (w > bestMatch._attributes.width)) {
            bestMatch = companion
          }
        }
      })
    }
    else {

      self.companionBox.style.width = data._attributes.width + "px"
      self.companionBox.style.height = data._attributes.height + "px"
      bestMatch = data
    }

    return bestMatch
  }

  /**
   * return time in miliseconds
   */
  self.parseTime = function (time) {
    return (time.split(":")[0] * 3600 + time.split(":")[1] * 60 + time.split(":")[2]) * 1000
  }

}
