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

To deploy to Kubernetes:

1. Rebuild the local Jenkins image so it includes `kubectl`: run `docker compose up -d --build` from the repository root. The default kubectl is v1.35.0; if your cluster version differs, choose a client within one minor version and rebuild with `KUBECTL_VERSION=v1.xx.y docker compose up -d --build`.
2. Add a Jenkins **Secret file** credential containing a kubeconfig, with ID `kubeconfig`. Its Kubernetes API server address must be reachable from inside the Jenkins container, and its user needs permission to manage deployments, services, namespaces, and secrets.
3. Ensure the Docker Hub repository for the image is available to your cluster. The pipeline publishes the image and creates a pull secret using the existing `dockerhub-creds` Jenkins credential.
4. Run the pipeline with **Deploy to Kubernetes** enabled. It deploys to the `default` namespace and creates a `LoadBalancer` Service.

Check the service with `kubectl get service hello-world-angular --namespace default`; on a local cluster, use the displayed address, or `kubectl port-forward service/hello-world-angular 8080:80 --namespace default` and open [http://localhost:8080](http://localhost:8080).
