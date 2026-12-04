/*
 * Magazine sample
*/

var BOOK_ASSET_BASE = '../../../assets/figma/';

// Native page size from Figma exports (1650 x 2550 per page).
var BOOK_PAGE_WIDTH = 1650;
var BOOK_PAGE_HEIGHT = 2550;
var BOOK_WIDTH = BOOK_PAGE_WIDTH * 2;
var BOOK_HEIGHT = BOOK_PAGE_HEIGHT;
var BOOK_VIEW_SCALE = 0.8;

function getViewScale() {
	return isEmbedMode() ? 0.94 : BOOK_VIEW_SCALE;
}

var PAGE_SOURCES = {
	1: 'book-cover.png',
	2: 'book-content-1.png',
	3: 'book-content-1-1.png',
	4: 'book-content-2.png',
	5: 'book-content-2-2.png',
	6: 'book-content-3.png',
	7: 'book-content-3-3.png',
	8: 'book-content-4.png',
	9: 'book-content-4-4.png'
};

var PAGE_OVERRIDES = {};
var CONFIGURED_PAGE_COUNT = 9;

function getConfiguredPageCount() {
	if ($('.magazine').turn('is')) {
		return $('.magazine').turn('pages') || CONFIGURED_PAGE_COUNT;
	}
	return CONFIGURED_PAGE_COUNT;
}

function getPageSrc(page) {
	if (PAGE_OVERRIDES[page]) {
		return PAGE_OVERRIDES[page];
	}
	if (PAGE_SOURCES[page]) {
		return BOOK_ASSET_BASE + PAGE_SOURCES[page];
	}
	// Fallback for extra CMS spreads without a static asset.
	return PAGE_OVERRIDES[page] || BOOK_ASSET_BASE + 'book-content-4.png';
}

function refreshLoadedPageImages() {
	var maxPages = getConfiguredPageCount();
	for (var page = 1; page <= maxPages; page++) {
		var src = getPageSrc(page);
		$('.thumbnails .page-' + page).attr('src', src);
	}

	if (!$('.magazine').turn('is')) {
		return;
	}

	var pageObjs = $('.magazine').data().pageObjs || {};
	Object.keys(pageObjs).forEach(function(pageKey) {
		var page = parseInt(pageKey, 10);
		var el = pageObjs[pageKey];
		if (!page || !el) return;
		var $img = $(el).find('img').first();
		if ($img.length) {
			$img.attr('src', getPageSrc(page));
		}
	});
}

function applyPageOverrides(pagesMap) {
	PAGE_OVERRIDES = {};
	if (pagesMap && typeof pagesMap === 'object') {
		Object.keys(pagesMap).forEach(function(key) {
			var page = parseInt(key, 10);
			var src = pagesMap[key];
			if (!page || typeof src !== 'string' || !src) return;
			PAGE_OVERRIDES[page] = src;
		});
	}
	refreshLoadedPageImages();
}

function ensureMagazinePageCount(pageCount) {
	var nextCount = Math.max(1, Math.round(pageCount || CONFIGURED_PAGE_COUNT));
	CONFIGURED_PAGE_COUNT = nextCount;

	if (!$('.magazine').turn('is')) {
		return;
	}

	var current = $('.magazine').turn('pages');
	if (current === nextCount) {
		return;
	}

	try {
		// turn.js removes trailing pages when shrinking; growing relies on `missing`.
		$('.magazine').turn('pages', nextCount);
		refreshLoadedPageImages();
	} catch (err) {
		// Older turn builds may not support pages setter mid-flight.
	}
}

function addPage(page, book) {

	var id, pages = book.turn('pages');

	// Create a new element for this page
	var element = $('<div />', {});

	// Add the page to the flipbook
	if (book.turn('addPage', element, page)) {

		// Add the initial HTML
		// It will contain a loader indicator and a gradient
		element.html('<div class="gradient"></div><div class="loader"></div>');

		// Load the page
		loadPage(page, element);
	}

}

function loadPage(page, pageElement) {

	// Create an image element

	var img = $('<img />');

	img.mousedown(function(e) {
		e.preventDefault();
	});

	img.load(function() {
		
		// Set the size
		$(this).css({width: '100%', height: '100%'});

		// Add the image to the page after loaded

		$(this).appendTo(pageElement);

		// Remove the loader indicator
		
		pageElement.find('.loader').remove();
	});

	// Load the page

	img.attr('src', getPageSrc(page));

}

// Zoom in / Zoom out

function zoomTo(event) {

		setTimeout(function() {
			if ($('.magazine-viewport').data().regionClicked) {
				$('.magazine-viewport').data().regionClicked = false;
			} else {
				if ($('.magazine-viewport').zoom('value')==1) {
					$('.magazine-viewport').zoom('zoomIn', event);
				} else {
					$('.magazine-viewport').zoom('zoomOut');
				}
			}
		}, 1);

}



// Load regions

function loadRegions(page, element) {
	// Custom book pages have no interactive regions.
}

// Add region

function addRegion(region, pageElement) {
	
	var reg = $('<div />', {'class': 'region  ' + region['class']}),
		options = $('.magazine').turn('options'),
		pageWidth = options.width/2,
		pageHeight = options.height;

	reg.css({
		top: Math.round(region.y/pageHeight*100)+'%',
		left: Math.round(region.x/pageWidth*100)+'%',
		width: Math.round(region.width/pageWidth*100)+'%',
		height: Math.round(region.height/pageHeight*100)+'%'
	}).attr('region-data', $.param(region.data||''));


	reg.appendTo(pageElement);
}

// Process click on a region

function regionClick(event) {

	var region = $(event.target);

	if (region.hasClass('region')) {

		$('.magazine-viewport').data().regionClicked = true;
		
		setTimeout(function() {
			$('.magazine-viewport').data().regionClicked = false;
		}, 100);
		
		var regionType = $.trim(region.attr('class').replace('region', ''));

		return processRegion(region, regionType);

	}

}

// Process the data of every region

function processRegion(region, regionType) {

	data = decodeParams(region.attr('region-data'));

	switch (regionType) {
		case 'link' :

			window.open(data.url);

		break;
		case 'zoom' :

			var regionOffset = region.offset(),
				viewportOffset = $('.magazine-viewport').offset(),
				pos = {
					x: regionOffset.left-viewportOffset.left,
					y: regionOffset.top-viewportOffset.top
				};

			$('.magazine-viewport').zoom('zoomIn', pos);

		break;
		case 'to-page' :

			$('.magazine').turn('page', data.page);

		break;
	}

}

// Load large page

function loadLargePage(page, pageElement) {
	
	var img = $('<img />');

	img.load(function() {

		var prevImg = pageElement.find('img');
		$(this).css({width: '100%', height: '100%'});
		$(this).appendTo(pageElement);
		prevImg.remove();
		
	});

	// Loadnew page
	
	img.attr('src', getPageSrc(page));
}

// Load small page

function loadSmallPage(page, pageElement) {
	
	var img = pageElement.find('img');

	img.css({width: '100%', height: '100%'});

	img.unbind('load');
	// Loadnew page

	img.attr('src', getPageSrc(page));
}

// http://code.google.com/p/chromium/issues/detail?id=128488

function isChrome() {

	return navigator.userAgent.indexOf('Chrome')!=-1;

}

function disableControls(page) {
		if (page==1)
			$('.previous-button').hide();
		else
			$('.previous-button').show();
					
		if (page==$('.magazine').turn('pages'))
			$('.next-button').hide();
		else
			$('.next-button').show();
}

// Set the width and height for the viewport

function resizeViewport() {

	var width = $(window).width(),
		height = $(window).height(),
		options = $('.magazine').turn('options');

	$('.magazine').removeClass('animated');

	$('.magazine-viewport').css({
		width: width,
		height: height
	}).
	zoom('resize');


	if ($('.magazine').turn('zoom')==1) {
		var bound = calculateBound({
			width: options.width,
			height: options.height,
			boundWidth: Math.min(options.width, width) * getViewScale(),
			boundHeight: Math.min(options.height, height) * getViewScale()
		});

		if (bound.width%2!==0)
			bound.width-=1;

			
		if (bound.width!=$('.magazine').width() || bound.height!=$('.magazine').height()) {

			$('.magazine').turn('size', bound.width, bound.height);

			if ($('.magazine').turn('page')==1)
				$('.magazine').turn('peel', 'br');

			$('.next-button').css({height: bound.height, backgroundPosition: '-38px '+(bound.height/2-32/2)+'px'});
			$('.previous-button').css({height: bound.height, backgroundPosition: '-4px '+(bound.height/2-32/2)+'px'});
		}

		$('.magazine').css({top: -bound.height/2, left: -bound.width/2});
	}

	var magazineOffset = $('.magazine').offset(),
		boundH = height - magazineOffset.top - $('.magazine').height(),
		marginTop = (boundH - $('.thumbnails > div').height()) / 2;

	if (marginTop<0) {
		$('.thumbnails').css({height:1});
	} else {
		$('.thumbnails').css({height: boundH});
		$('.thumbnails > div').css({marginTop: marginTop});
	}

	if (magazineOffset.top<$('.made').height())
		$('.made').hide();
	else
		$('.made').show();

	$('.magazine').addClass('animated');
	
}

// Desktop scroll wheel flips pages (scroll down = next, up = previous).

function isEmbedMode() {
	return /[?&]embed=1(?:&|$)/.test(window.location.search);
}

function setupEmbedBridge() {
	if (!isEmbedMode()) {
		return;
	}

	$('body').addClass('embed-mode');
	$('.thumbnails, .zoom-icon').hide();

	// Parent drives page turns; block zoom and direct flipbook interaction.
	$('.magazine-viewport').unbind('zoom.tap zoom.doubleTap');
	$('.next-button, .previous-button').off('click');

	$('.magazine-viewport').on('click.embedAdvance', function(event) {
		event.preventDefault();
		window.parent.postMessage({ type: 'hf-flipbook-advance' }, '*');
	});

	var pendingPageRequest = null;

	function postReady() {
		window.parent.postMessage({ type: 'hf-flipbook-ready' }, '*');
	}

	function applyPageRequest(request) {
		if (!request || !$('.magazine').turn('is')) {
			return false;
		}

		var maxPages = getConfiguredPageCount();
		var page = Math.max(1, Math.min(maxPages, Math.round(request.page)));
		var duration = request.animate ? 1000 : 0;
		var current = $('.magazine').turn('page');

		if (current === page) {
			return true;
		}

		try {
			$('.magazine').turn('disable', false);
			$('.magazine').turn('stop');
			$('.magazine').turn('options', { duration: duration });
			$('.magazine').turn('page', page);
			return true;
		} catch (err) {
			// Ignore turn errors while the magazine is still initializing.
			return false;
		}
	}

	function flushPendingPage() {
		if (!pendingPageRequest) return;
		if (applyPageRequest(pendingPageRequest)) {
			pendingPageRequest = null;
		}
	}

	// Announce ready more than once — parent listeners can attach after first post.
	postReady();
	window.setTimeout(postReady, 50);
	window.setTimeout(postReady, 250);
	window.setTimeout(flushPendingPage, 60);
	window.setTimeout(flushPendingPage, 300);

	window.addEventListener('message', function(event) {
		var data = event.data;
		if (!data || typeof data.type !== 'string') {
			return;
		}

		if (data.type === 'hf-flipbook-ping') {
			postReady();
			flushPendingPage();
			return;
		}

		if (data.type === 'hf-flipbook-set-page') {
			pendingPageRequest = {
				page: data.page,
				animate: Boolean(data.animate)
			};
			flushPendingPage();
			return;
		}

		if (data.type === 'hf-flipbook-resize') {
			if ($('.magazine').turn('is')) {
				resizeViewport();
			}
			return;
		}

		if (data.type === 'hf-flipbook-set-pages') {
			applyPageOverrides(data.pages);
			return;
		}

		if (data.type === 'hf-flipbook-configure') {
			if (typeof data.pageCount === 'number') {
				ensureMagazinePageCount(data.pageCount);
			}
			if (data.pages) {
				applyPageOverrides(data.pages);
			}
		}
	});
}


function enableScrollFlip() {
	if (isEmbedMode()) {
		return;
	}

	if ($.isTouch) {
		return;
	}

	var lockUntil = 0;
	var scrollLockMs = 1000;
	var desktopMinWidth = 821;

	window.addEventListener('wheel', function(event) {
		if (window.innerWidth < desktopMinWidth) {
			return;
		}

		if (!$('.magazine').turn('is')) {
			return;
		}

		if ($('.magazine-viewport').zoom('value') != 1) {
			return;
		}

		var now = Date.now();

		if (now < lockUntil) {
			event.preventDefault();
			return;
		}

		var page = $('.magazine').turn('page');
		var pages = $('.magazine').turn('pages');
		var deltaY = event.deltaY;

		if (deltaY > 0 && page < pages) {
			event.preventDefault();
			lockUntil = now + scrollLockMs;
			$('.magazine').turn('next');
		} else if (deltaY < 0 && page > 1) {
			event.preventDefault();
			lockUntil = now + scrollLockMs;
			$('.magazine').turn('previous');
		}
	}, { passive: false });
}


// Number of views in a flipbook

function numberOfViews(book) {
	return book.turn('pages') / 2 + 1;
}

// Current view in a flipbook

function getViewNumber(book, page) {
	return parseInt((page || book.turn('page'))/2 + 1, 10);
}

function moveBar(yes) {
	if (Modernizr && Modernizr.csstransforms) {
		$('#slider .ui-slider-handle').css({zIndex: yes ? -1 : 10000});
	}
}

function setPreview(view) {

	var previewWidth = 112,
		previewHeight = 73,
		previewSrc = 'pages/preview.jpg',
		preview = $(_thumbPreview.children(':first')),
		numPages = (view==1 || view==$('#slider').slider('option', 'max')) ? 1 : 2,
		width = (numPages==1) ? previewWidth/2 : previewWidth;

	_thumbPreview.
		addClass('no-transition').
		css({width: width + 15,
			height: previewHeight + 15,
			top: -previewHeight - 30,
			left: ($($('#slider').children(':first')).width() - width - 15)/2
		});

	preview.css({
		width: width,
		height: previewHeight
	});

	if (preview.css('background-image')==='' ||
		preview.css('background-image')=='none') {

		preview.css({backgroundImage: 'url(' + previewSrc + ')'});

		setTimeout(function(){
			_thumbPreview.removeClass('no-transition');
		}, 0);

	}

	preview.css({backgroundPosition:
		'0px -'+((view-1)*previewHeight)+'px'
	});
}

// Width of the flipbook when zoomed in

function largeMagazineWidth() {
	
	return Math.round(BOOK_WIDTH * 2.4);

}

// decode URL Parameters

function decodeParams(data) {

	var parts = data.split('&'), d, obj = {};

	for (var i =0; i<parts.length; i++) {
		d = parts[i].split('=');
		obj[decodeURIComponent(d[0])] = decodeURIComponent(d[1]);
	}

	return obj;
}

// Calculate the width and height of a square within another square

function calculateBound(d) {
	
	var bound = {width: d.width, height: d.height};

	if (bound.width>d.boundWidth || bound.height>d.boundHeight) {
		
		var rel = bound.width/bound.height;

		if (d.boundWidth/rel>d.boundHeight && d.boundHeight*rel<=d.boundWidth) {
			
			bound.width = Math.round(d.boundHeight*rel);
			bound.height = d.boundHeight;

		} else {
			
			bound.width = d.boundWidth;
			bound.height = Math.round(d.boundWidth/rel);
		
		}
	}
		
	return bound;
}