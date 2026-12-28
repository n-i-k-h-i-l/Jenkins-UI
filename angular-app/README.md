# Angular Hello World

A standalone Angular single-page application that displays a Hello World message.

## Run locally

Requires Node.js 22.22.3 or newer in the 22.x line.

```bash
npm ci
npm start
```

Open [http://localhost:4200](http://localhost:4200).

## Test and build

```bash
npm test -- --watch=false
npm run build -- --configuration production
```

The production files are generated under `dist/angular-app/browser/`.

## Jenkins

Configure the Jenkins NodeJS tool named `NodeJS-22` and use `angular-app/Jenkinsfile` as the pipeline script path. The pipeline installs dependencies, runs tests, builds the production app, builds a Docker image served by Nginx, and archives the generated static files.
