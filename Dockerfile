# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /src

RUN --mount=type=bind,source=package.json,target=package.json \
    --mount=type=bind,source=package-lock.json,target=package-lock.json \
    --mount=type=secret,id=npmrc,target=/root/.npmrc,required=false \
    --mount=type=cache,target=/root/.npm \
    npm ci

COPY . .

ARG INCLUDE_DRAFTS=0
RUN npm test && npm run lint && \
    if [ "$INCLUDE_DRAFTS" = "1" ]; then \
      npm run validate:preview && npm run build:preview; \
    else \
      npm run validate && npm run build; \
    fi && \
    npm run smoke

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/dist /usr/share/nginx/html
EXPOSE 8080
LABEL org.opencontainers.image.title="five-windows-until-midnight"
LABEL org.opencontainers.image.description="Новогодний подарок «Пять окон до полуночи»"
