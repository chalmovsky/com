// www.chalmovsky.com sends everybody to the same page on chalmovsky.com.
export default {
  fetch(request) {
    const url = new URL(request.url);
    return Response.redirect('https://chalmovsky.com' + url.pathname + url.search, 301);
  },
};
