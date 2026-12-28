# Local Jenkins POC & Hello World Apps

A lightweight local Jenkins setup (`jenkins/jenkins:lts-jdk21`) paired with two Hello World REST APIs, an Angular single-page app, and declarative CI/CD pipelines:

- **Java 21 REST API** (`app/` + `app/Jenkinsfile`) — runs directly on the JDK 21 bundled inside `jenkins/jenkins:lts-jdk21` with zero extra plugins or build tools.
- **Node.js REST API** (`node-app/` + `node-app/Jenkinsfile`) — uses built-in `node:http` and `node:test` (zero `node_modules`), configured via the Jenkins **NodeJS** plugin.
- **Angular Hello World app** (`angular-app/` + `angular-app/Jenkinsfile`) — builds a static single-page app, served from an Nginx Docker image; uses the Jenkins **NodeJS** plugin.

## Project Structure

```text
.
├── docker-compose.yml                 # Local Jenkins LTS (JDK 21) + Docker socket mount
├── Dockerfile.jenkins                 # Jenkins LTS (JDK 21) image with Docker CLI and kubectl
├── README.md                          # Setup, UI tips, and pipeline steps
├── app/
│   ├── Dockerfile                     # Container image for the Java 21 REST API
│   ├── Jenkinsfile                    # Declarative CI/CD pipeline for the Java 21 API
│   ├── src/HelloWorldServer.java      # Zero-dependency Java 21 REST API server (port 8081)
│   └── test/HelloWorldServerTest.java # Self-contained Java HTTP integration tests
├── angular-app/
│   ├── Dockerfile                     # Nginx image for the Angular production build
│   ├── Jenkinsfile                    # Angular test, build, archive, and Docker pipeline
│   ├── k8s/                           # Kubernetes Deployment and LoadBalancer Service
│   ├── package.json                   # Angular CLI scripts and dependencies
│   └── src/app/                       # Angular Hello World UI and component test
└── node-app/
    ├── Dockerfile                     # Container image for the Node.js REST API
    ├── Jenkinsfile                    # Declarative CI/CD pipeline for the Node.js API
    ├── package.json                   # Node.js scripts (start, test, lint)
    ├── src/server.js                  # Zero-dependency Node.js REST API server (port 8082)
    └── test/server.test.js            # Built-in node:test HTTP integration tests
```

---

## 1. Start Jenkins Locally

From the project root, build and start the Jenkins container in the background (uses `Dockerfile.jenkins` to bundle the `docker` CLI alongside `jenkins/jenkins:lts-jdk21`):

```bash
docker compose up -d --build
```

> **Linux note:** `docker-compose.yml` uses `group_add: ["0"]` for `/var/run/docker.sock` on macOS Docker Desktop. On Linux, replace `"0"` with your host `docker` group ID (`stat -c '%g' /var/run/docker.sock`).

Optional check to confirm `jenkins-poc` is running:

```bash
docker compose ps
```

---

## 2. Unlock & Open the UI

1. Print the generated initial admin password:

   ```bash
   docker exec jenkins-poc cat /var/jenkins_home/secrets/initialAdminPassword
   ```

2. Open [http://localhost:8080](http://localhost:8080) in your browser.
3. Paste the initial admin password, click **Install suggested plugins**, and create your first admin user.

---

## 3. UI & Pipeline View Tips for a POC

- **Stick to the built-in UI + Pipeline Graph View:** If you want a cleaner stage graph, install the **Pipeline Graph View** plugin inside the native UI (**Manage Jenkins → Plugins → Available plugins**) rather than relying on Blue Ocean, which has been deprecated since July 2026.
- **Create your POC job directly in the UI:** Go to **New Item → Pipeline**, name your job, and paste the declarative Jenkinsfile into **Pipeline script** (no Git repo required for the very first smoke test).

---

## 4. Run the Java 21 Hello World REST API Pipeline

The Java REST API (`app/src/HelloWorldServer.java`) runs on default port **`8081`** and exposes `GET /`, `GET /hello?name=Jenkins`, and `GET /health`.

### Option A: Using the Jenkins UI (No Git Repo Required)

1. In Jenkins, go to **New Item → Pipeline**, name it `hello-world-java-api`, and click **OK**.
2. Copy `app/` into the Jenkins job workspace inside the container:

   ```bash
   docker exec jenkins-poc mkdir -p /var/jenkins_home/workspace/hello-world-java-api
   docker cp app jenkins-poc:/var/jenkins_home/workspace/hello-world-java-api/
   docker exec -u root jenkins-poc chown -R jenkins:jenkins /var/jenkins_home/workspace/hello-world-java-api
   ```

3. Under **Pipeline → Definition**, keep **Pipeline script**, paste the contents of `app/Jenkinsfile` from this repo, and click **Save**.
4. Click **Build Now**.

### Option B: Using Git (`Pipeline script from SCM`)

1. Go to **New Item → Pipeline** and name your job (for example, `hello-world-java-api`).
2. Under **Pipeline → Definition**, select **Pipeline script from SCM → Git**.
3. Enter your repository URL and set **Script Path** to `app/Jenkinsfile`.
4. Click **Save**, then **Build Now**.

The pipeline runs **Environment Check → Build → Test → Package → Smoke Test**, stamps the build display name with the version (`1.0.<build>-g<sha>` or Git tag), and archives `app/build/hello-world-api-<version>.jar`.

### Run & Verify the Java API Locally (Optional)

```bash
mkdir -p build/classes
javac --release 21 -d build/classes app/src/HelloWorldServer.java
java -cp build/classes HelloWorldServer 8081
```

Test endpoints in another terminal:

```bash
curl http://localhost:8081/
curl "http://localhost:8081/hello?name=Jenkins"
curl http://localhost:8081/health
```

---

## 5. Run the Node.js Hello World REST API Pipeline

The Node.js REST API (`node-app/src/server.js`) runs on default port **`8082`** and exposes `GET /`, `GET /hello?name=Jenkins`, and `GET /health`.

### Step 1: Enable NodeJS in Jenkins

Because `jenkins/jenkins:lts-jdk21` does not preinstall Node.js:

1. Go to **Manage Jenkins → Plugins → Available plugins**, search for **NodeJS**, and install it.
2. Go to **Manage Jenkins → Tools → NodeJS installations → Add NodeJS**.
3. Set **Name** to `NodeJS-22`, check **Install automatically**, select Node.js 22.22.3 or newer in the 22.x line, and click **Save**.

### Step 2 (Option A): Using the Jenkins UI (No Git Repo Required)

1. In Jenkins, go to **New Item → Pipeline**, name it `hello-world-node-api`, and click **OK**.
2. Copy `node-app/` into the Jenkins job workspace inside the container:

   ```bash
   docker exec jenkins-poc mkdir -p /var/jenkins_home/workspace/hello-world-node-api
   docker cp node-app jenkins-poc:/var/jenkins_home/workspace/hello-world-node-api/
   docker exec -u root jenkins-poc chown -R jenkins:jenkins /var/jenkins_home/workspace/hello-world-node-api
   ```

3. Under **Pipeline → Definition**, keep **Pipeline script**, paste the contents of `node-app/Jenkinsfile` from this repo, and click **Save**.
4. Click **Build Now**.

### Step 2 (Option B): Using Git (`Pipeline script from SCM`)

1. Go to **New Item → Pipeline** and name your job (for example, `hello-world-node-api`).
2. Under **Pipeline → Definition**, select **Pipeline script from SCM → Git**.
3. Enter your repository URL and set **Script Path** to `node-app/Jenkinsfile`.
4. Click **Save**, then **Build Now**.

The pipeline runs **Environment Check → Syntax Check (`npm run lint`) → Test (`npm test`) → Package (`npm pack`) → Smoke Test** and archives `node-app/dist/*.tgz`.

### Run & Verify the Node.js API Locally (Optional)

```bash
cd node-app
npm run lint
npm test
npm start
```

Test endpoints in another terminal:

```bash
curl http://localhost:8082/
curl "http://localhost:8082/hello?name=Jenkins"
curl http://localhost:8082/health
```

---

## 6. Run the Angular Hello World Pipeline

The Angular application (`angular-app/`) displays a Hello World page and builds to static files under `dist/angular-app/browser/`.

The NodeJS Jenkins tool configured for the Node.js pipeline (`NodeJS-22`) can also be used for Angular.

### Run and test locally

```bash
cd angular-app
npm ci
npm test -- --watch=false
npm run build -- --configuration production
npm start
```

Open [http://localhost:4200](http://localhost:4200) to view the app.

### Run in Jenkins

Create a Pipeline job using **Pipeline script from SCM** and set the script path to `angular-app/Jenkinsfile`. It runs **Install → Test → Build → Docker Build → Docker Push** and archives the production static files. Docker Hub push uses the `dockerhub-creds` Jenkins credential.

### Deploy to Kubernetes

The local Jenkins image includes `kubectl`. Rebuild/restart it with `docker compose up -d --build`. The default kubectl version is v1.35.0; if your cluster version differs, choose a client within one minor release and rebuild with `KUBECTL_VERSION=v1.xx.y docker compose up -d --build`.

1. In Jenkins, add a **Secret file** credential containing a kubeconfig and set its ID to `kubeconfig`. Configure its API server address so it is reachable from inside the Jenkins container. The kubeconfig user needs permission to manage deployments, services, namespaces, and secrets.
2. Make sure the Docker Hub repository can be pulled by the cluster. When deployment is enabled, the pipeline pushes the image regardless of the `PUSH_TO_DOCKER_HUB` setting and creates/updates a Kubernetes pull secret using `dockerhub-creds`.
3. Run the Angular pipeline with **Deploy to Kubernetes** enabled. It deploys the app and a `LoadBalancer` Service into the `default` namespace.

Check the service address with `kubectl get service hello-world-angular --namespace default`. For local access, port-forward with `kubectl port-forward service/hello-world-angular 8080:80 --namespace default` and open [http://localhost:8080](http://localhost:8080).

## 7. Configure Docker Hub Push

The Java, Node.js, and Angular Jenkinsfiles include **Docker Build** and **Docker Push** stages that tag and push `<dockerhub-user>/<image>:<APP_VERSION>` and `:latest`.

1. On Docker Hub, go to **Account Settings → Personal access tokens** and create a token with **Read & Write** permissions.
2. In Jenkins, go to **Manage Jenkins → Credentials → System → Global credentials → Add Credentials**.
3. Choose **Username with password**:
   - **Username:** your Docker Hub username
   - **Password:** your Docker Hub Personal Access Token
   - **ID:** `dockerhub-creds`
4. Click **Create**.
5. Run your pipeline (**Build Now** or **Build with Parameters**). For Angular deployments, the image must be pushed even if `PUSH_TO_DOCKER_HUB` is unchecked.

---

## 8. Stop or Reset Jenkins

Stop the container (keeps `jenkins_home` volume and jobs/plugins):

```bash
docker compose down
```

Tear down when finished: `docker compose down -v` removes the container and the `jenkins_home` volume.

```bash
docker compose down -v
```
