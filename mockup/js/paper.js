/*
 * Shared parts of the paper pages. Change them here and every page follows.
 *
 * Receipts (sign in, create account, forgot password, signed out):
 * The pages just hold <receipt-header></receipt-header> and <receipt-footer></receipt-footer>.
 * The footer is the nav bar, the barcode and the version line.
 *
 * Report sheets (the app pages):
 * <sheet-header></sheet-header> is the report header: brand, page links and who's signed in
 * (name and job title, the profile picture, then the sign-out button).
 * <sheet-footer page="1 of 129"></sheet-footer> is the bottom line: version, page number, print time.
 *
 * <vhuman-logo></vhuman-logo> is the V on its own.
 *
 * Load this in <head>, before the page body, so both are in place on first paint.
 */
(function () {
  // the vHuman V, traced from vhumanstudios.com
  var LOGO = '<svg class="receipt-logo" viewBox="355 441 544 491" width="1.108em" height="1em" aria-hidden="true"><path d="M355 441 L578 441 L578 474 L553 476 L553 477 L543 478 L543 479 L539 479 L539 480 L531 482 L524 489 L523 505 L527 513 L529 522 L534 531 L534 534 L536 536 L536 539 L538 541 L538 544 L540 546 L540 549 L542 551 L542 554 L544 556 L549 572 L551 574 L551 577 L553 579 L553 582 L555 584 L555 587 L560 596 L561 602 L567 614 L567 617 L570 621 L570 624 L576 636 L579 647 L586 661 L587 667 L590 671 L590 674 L596 686 L596 689 L598 691 L598 694 L600 696 L600 699 L606 711 L606 714 L608 716 L608 719 L610 721 L610 724 L616 736 L620 749 L622 751 L622 754 L624 756 L624 759 L626 761 L626 764 L628 766 L628 769 L630 771 L630 774 L632 776 L632 779 L634 781 L634 784 L636 786 L636 789 L638 791 L638 794 L640 794 L642 790 L642 787 L649 775 L649 772 L659 753 L659 750 L664 742 L664 739 L670 729 L670 726 L675 718 L675 715 L681 705 L681 702 L687 692 L687 689 L693 679 L693 676 L703 657 L703 654 L715 631 L715 628 L725 609 L725 606 L736 585 L736 582 L742 572 L742 569 L746 563 L746 560 L758 536 L759 530 L762 524 L762 520 L763 520 L764 508 L763 508 L762 499 L760 495 L758 494 L758 492 L755 489 L753 489 L751 486 L749 486 L748 484 L744 482 L738 481 L732 478 L701 474 L701 441 L899 441 L899 475 L888 476 L888 477 L884 477 L878 480 L872 481 L860 487 L856 491 L854 491 L852 494 L850 494 L847 498 L845 498 L835 508 L835 510 L830 514 L830 516 L825 521 L822 528 L820 529 L818 535 L816 536 L803 562 L803 565 L794 581 L794 584 L781 608 L781 611 L772 627 L772 630 L762 648 L762 651 L753 667 L753 670 L743 688 L743 691 L736 703 L736 706 L719 739 L719 742 L711 756 L711 759 L691 799 L691 802 L673 838 L673 841 L666 853 L666 856 L660 866 L660 869 L643 903 L643 906 L639 912 L639 915 L634 923 L634 926 L631 932 L583 932 L578 916 L574 909 L573 903 L569 896 L568 890 L566 888 L565 882 L559 870 L556 859 L554 857 L553 851 L547 839 L546 833 L540 821 L535 805 L533 803 L529 789 L523 777 L520 766 L517 762 L515 753 L512 749 L508 735 L506 733 L506 730 L500 718 L496 705 L494 703 L493 697 L491 695 L491 692 L485 680 L485 677 L479 665 L479 662 L477 660 L476 654 L474 652 L474 649 L472 647 L472 644 L466 632 L466 629 L464 627 L464 624 L458 612 L454 599 L452 597 L448 584 L446 582 L445 576 L438 562 L437 556 L434 552 L430 539 L427 535 L427 532 L419 516 L417 515 L416 511 L413 509 L410 503 L399 492 L397 492 L395 489 L393 489 L389 485 L381 481 L366 477 L366 476 L360 476 L360 475 L355 474 Z"/></svg>';

  // A real Code 128 (set B) barcode that scans as "vHuman". One unit of the viewBox is one
  // bar module; the 2 blank units at each end plus the receipt's side padding make the quiet zone.
  var BARCODE = '<svg class="receipt-barcode" viewBox="0 0 105 1" preserveAspectRatio="none" aria-hidden="true"><path d="M2 0h2v1h-2zM5 0h1v1h-1zM8 0h1v1h-1zM13 0h4v1h-4zM18 0h1v1h-1zM21 0h1v1h-1zM24 0h2v1h-2zM29 0h1v1h-1zM31 0h1v1h-1zM35 0h1v1h-1zM38 0h4v1h-4zM44 0h1v1h-1zM46 0h4v1h-4zM51 0h3v1h-3zM55 0h1v1h-1zM57 0h1v1h-1zM60 0h1v1h-1zM62 0h2v1h-2zM68 0h2v1h-2zM74 0h1v1h-1zM76 0h1v1h-1zM79 0h1v1h-1zM82 0h1v1h-1zM84 0h4v1h-4zM90 0h2v1h-2zM95 0h3v1h-3zM99 0h1v1h-1zM101 0h2v1h-2z"/></svg>';

  // SF Symbols "rectangle.portrait.and.arrow.right", the sign-out button beside the profile picture
  var SIGN_OUT_ICON = '<svg class="sheet-signout-icon" viewBox="215 -1834 2402 2224" aria-hidden="true"><path d="M673 350Q472 350 364 242Q255 134 255 -68L255 -1375Q255 -1577 364 -1686Q472 -1794 673 -1794L1519 -1794Q1720 -1794 1829 -1686Q1937 -1577 1937 -1375L1937 -989L1776 -989L1776 -1376Q1776 -1499 1709 -1566Q1642 -1633 1519 -1633L673 -1633Q550 -1633 483 -1566Q416 -1499 416 -1376L416 -68Q416 56 483 123Q550 189 673 189L1519 189Q1642 189 1709 123Q1776 56 1776 -68L1776 -455L1937 -455L1937 -68Q1937 134 1829 242Q1720 350 1519 350ZM1114 -722Q1114 -754 1137 -778Q1160 -802 1191 -802L2208 -802L2478 -789Q2505 -788 2525 -769Q2545 -750 2545 -722Q2545 -695 2525 -676Q2505 -656 2478 -655L2208 -643L1191 -643Q1160 -643 1137 -667Q1114 -690 1114 -722ZM2110 -1061Q2110 -1093 2130 -1113Q2150 -1133 2180 -1133Q2209 -1133 2233 -1110L2551 -780Q2566 -765 2572 -751Q2577 -737 2577 -722Q2577 -707 2572 -693Q2566 -679 2551 -664L2233 -335Q2209 -311 2180 -311Q2150 -311 2130 -332Q2110 -353 2110 -384Q2110 -417 2134 -438L2299 -593L2437 -722L2299 -852L2134 -1006Q2110 -1027 2110 -1061Z"/></svg>';

  var HEADER =
    '<header class="receipt-head">' +
      LOGO +
      '<p class="receipt-title as-is">vHUMAN</p>' +
      '<p class="as-is">eve@vhumanstudios.com</p>' +
      '<p>(202) 456-7041</p>' +
      '<p class="as-is">vhumanstudios.com</p>' +
      '<p class="receipt-date">December 1, 2026 &nbsp;09:41 AM</p>' +
    '</header>' +
    '<hr class="receipt-rule">';

  // What the nav bar says on each page: two links sit left and right, one is centered.
  // It always sits in the same spot, just above the barcode.
  var SIGN_IN_NAV = ['<a href="forgot-password.html">Forgot password?</a>', '<a href="register.html">Set up account</a>'];
  var NAV = {
    'index.html': SIGN_IN_NAV,
    'register.html': ['<span>Have an account? <a href="index.html">Sign in</a></span>'],
    'forgot-password.html': ['<span>Remembered it? <a href="index.html">Back to sign in</a></span>'],
    'logout.html': SIGN_IN_NAV
  };

  function footer() {
    var here = location.pathname.split('/').pop() || 'index.html';
    var links = (NAV[here] || SIGN_IN_NAV).join('');
    return '<hr class="receipt-rule">' +
      '<nav class="receipt-links" aria-label="Account">' + links + '</nav>' +
      '<hr class="receipt-rule">' +
      BARCODE +
      '<p class="receipt-foot">Sesame 2.4.0 \u00b7 <a href="mailto:support@vhumanstudios.com">Support</a></p>';
  }

  function define(name, html) {
    customElements.define(name, class extends HTMLElement {
      connectedCallback() { if (!this.firstChild) this.innerHTML = typeof html === 'function' ? html(this) : html; }
    });
  }
  define('receipt-header', HEADER);
  define('vhuman-logo', LOGO); // just the V, for pages that lay out their own header

  // Report sheets. Each app page belongs to one of these sections, which the nav underlines.
  var SECTIONS = [
    ['dashboard.html', 'Overview', ['dashboard.html']],
    ['employees.html', 'People', ['employees.html', 'employee.html', 'employee-new.html', 'employee-edit.html']],
    ['settings.html', 'Settings', ['settings.html']]
  ];

  function sheetHeader() {
    var here = location.pathname.split('/').pop() || 'dashboard.html';
    var nav = SECTIONS.map(function (s) {
      var current = s[2].indexOf(here) !== -1 ? ' aria-current="page"' : '';
      return '<a href="' + s[0] + '"' + current + '>' + s[1] + '</a>';
    }).join('');
    return '<header class="sheet-head">' +
        '<div class="sheet-brand">' + LOGO +
          '<div><p class="sheet-company as-is">vHUMAN</p><p class="as-is">eve@vhumanstudios.com</p></div>' +
        '</div>' +
        '<nav class="sheet-nav" aria-label="Main">' + nav + '</nav>' +
        '<div class="sheet-meta">' +
          '<div>' +
            '<p><b class="as-is">Ari MONACO</b></p>' +
            '<p>IT admin</p>' +
          '</div>' +
          '<a class="sheet-avatar" href="settings.html" aria-label="Your profile">AM</a>' +
          '<a class="sheet-signout" href="logout.html" aria-label="Sign out" title="Sign out">' + SIGN_OUT_ICON + '</a>' +
        '</div>' +
      '</header>';
  }

  function sheetFooter(el) {
    return '<footer class="sheet-foot">' +
        '<span>Sesame 2.4.0 \u00b7 <a href="mailto:support@vhumanstudios.com">Support</a></span>' +
        '<span>*** Page ' + (el.getAttribute('page') || '1 of 1') + ' ***</span>' +
        '<span>December 1, 2026 &nbsp;09:41 AM</span>' +
      '</footer>';
  }

  define('sheet-header', sheetHeader);
  define('sheet-footer', sheetFooter);
  define('receipt-footer', footer);
})();
