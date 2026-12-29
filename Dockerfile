# 一阶段：构建 Vue 静态资源
FROM node:20 AS builder

WORKDIR /app/web

# 先拷贝依赖清单，充分利用构建缓存
COPY package.json yarn.lock ./

# 严格按 yarn.lock 安装依赖，保证可复现
RUN yarn install --frozen-lockfile

# 拷贝源码并构建（网关会把 /api 反代到后端）
COPY . .

ENV VITE_API_PREFIX=/api
RUN yarn build

# 二阶段：Nginx 托管静态资源
FROM nginx:alpine AS production

ENV TZ=Asia/Shanghai
RUN apk add --no-cache tzdata

# 拷贝构建产物与容器内 Nginx 配置（监听 3000，SPA history 回退）
COPY --from=builder /app/web/dist /usr/share/nginx/html
COPY --from=builder /app/web/docker/nginx/nginx.conf /etc/nginx/conf.d/default.conf

RUN find /usr/share/nginx/html -type d -exec chmod 755 {} \; \
    && find /usr/share/nginx/html -type f -exec chmod 644 {} \;

EXPOSE 3000

CMD ["nginx", "-g", "daemon off;"]