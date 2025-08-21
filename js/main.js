var $ = function (id) { return document.getElementById(id) }
var AddData;
var playerContainer = $('videoContainer')
var contentPlayer = $('mainContent')
var adPlayer = $('adContent')
var logBox = $("console");
var adSkip = $('skip')
var badge = $("badge");
var callingVamp = false
var videoPlayer = new Player()
var AdLoader = new AdLoader(videoPlayer)

var config = {
  contentUrl: "https://storage.googleapis.com/gvabox/media/samples/stock.mp4",
}

function init() {
  videoPlayer.loadMainContent(config.contentUrl, function () {
    requestAd("http://192.168.101.211:8181/getAdJson", AdLoader.loadAds)
  })
}

function requestAd(url, cb) {
  var xhr = new XMLHttpRequest();
  xhr.open('GET', url, true);
  xhr.onreadystatechange = function () {
    if (xhr.readyState === 4) {
      if (xhr.status === 200) {
        cb(xhr.responseText);
      }
    }
  };
  xhr.send();
}

function parseJSON(data) {
  if (typeof (data) === "string") {
    return JSON.parse(data)
  } else if (typeof (data) === "object") {
    return data
  }
}

function setBadge(text) { badge.textContent = text; }

function log(text) {
  var now = new Date();
  var time = now.toLocaleTimeString('en-IN');
  var t = time + " " + text
  var logtext = document.createElement("div")
  logtext.textContent = t;
  logBox.appendChild(logtext)
}