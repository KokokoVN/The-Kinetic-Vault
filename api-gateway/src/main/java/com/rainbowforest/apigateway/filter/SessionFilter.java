package com.rainbowforest.apigateway.filter;

import com.netflix.zuul.ZuulFilter;
import com.netflix.zuul.context.RequestContext;
import com.netflix.zuul.exception.ZuulException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import javax.servlet.http.HttpSession;

public class SessionFilter extends ZuulFilter {

    private static final Logger logger = LoggerFactory.getLogger(SessionFilter.class);

    @Autowired(required = false)
    private SessionRepository<? extends Session> sessionRepository;

    @Override
    public String filterType() {
        return "pre";
    }

    @Override
    public int filterOrder() {
        return 10;
    }

    @Override
    public boolean shouldFilter() {
        return true;
    }

    @Override
    public Object run() throws ZuulException {
        try {
            RequestContext ctx = RequestContext.getCurrentContext();
            String existingCookie = ctx.getRequest().getHeader("Cookie");
            HttpSession httpSession = ctx.getRequest().getSession(false);
            if (httpSession != null) {
                if (sessionRepository != null) {
                    sessionRepository.findById(httpSession.getId());
                }
                String sessionCookie = "SESSION=" + httpSession.getId();
                if (existingCookie != null && !existingCookie.trim().isEmpty()) {
                    if (!existingCookie.contains("SESSION=")) {
                        ctx.addZuulRequestHeader("Cookie", existingCookie + "; " + sessionCookie);
                    } else {
                        ctx.addZuulRequestHeader("Cookie", existingCookie);
                    }
                } else {
                    ctx.addZuulRequestHeader("Cookie", sessionCookie);
                }
                logger.debug("Session id: {}", httpSession.getId());
            } else if (existingCookie != null && !existingCookie.trim().isEmpty()) {
                ctx.addZuulRequestHeader("Cookie", existingCookie);
            }
        } catch (Exception e) {
            // Redis tat / khong ket noi duoc: khong lam sap ca gateway (500 GENERAL)
            logger.warn("SessionFilter bo qua (Redis/session): {}", e.toString());
        }
        return null;
    }
}