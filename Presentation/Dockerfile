FROM node:24-alpine AS build 

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@12.9.1 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --allow-build=@parcel/watcher --allow-build=esbuild --allow-build=msgpackr-extract

COPY . .
RUN ./node_modules/.bin/ng build 

FROM nginx:alpine
COPY nginx.conf /etc/nginx/minquartia.conf.template
COPY docker-entrypoint.d/15-runtime-config.sh /docker-entrypoint.d/15-runtime-config.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/15-runtime-config.sh && chmod +x /docker-entrypoint.d/15-runtime-config.sh
ENV PORT=80 BUSINESS_URL=http://webnegocio
COPY --from=build /app/dist/gestion_ambiental/browser/ /usr/share/nginx/html/

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
