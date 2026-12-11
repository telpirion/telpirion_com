title: "Building an Android XR surface scanner in Unity from first principles (Part 1)"
description:
    Go from a blank Unity 6 Universal Render Pipeline (URP) project to live table
    and wall mesh overlays with hands-first interaction on XREAL AURA wired XR
    glasses, without turnkey templates or large interaction frameworks.
slug: android-xr-surface-scanner-unity-part-1
image: /images/blog-android-xr-surface-scanner.jpg
state: published
date: 2026-12-11
tags:
- Android XR
- Unity
- OpenXR
- XREAL AURA
- URP
- C#

--------------------------------------------------------------------------------

*Go from a blank Unity 6 Universal Render Pipeline (URP) project to live table and wall mesh overlays with hands-first interaction on XREAL AURA wired XR glasses, without turnkey templates or large interaction frameworks.*

---

When you open Unity to build for Android XR, it's tempting to pick a turnkey Mixed Reality template, import several sample packs, and start tweaking prefabs. The catch is that templates hide *how* XR works behind pre-wired prefabs, vendor plug-ins, and sample scripts. When something misbehaves on real hardware, you end up debugging template scaffolding instead of your own app. Surface meshes can fail to appear, or a floating button might stop responding to hand input.

In Part 1 of this series, I walk through building a minimal Android XR app from first principles on Unity 6 (`6000.6.3f1`). I deploy it to XREAL AURA wired XR glasses, powered by Android XR, running Android 14 (API level 34). Part 2 adds Spatial Anchors on top of this same project.

By the end of this walkthrough, you have:

1. A clean Universal 3D (URP) Unity project wired for Android XR through OpenXR.
2. A live surface scanner scene that detects tables, walls, and angled flat panels, and then draws color-coded translucent meshes and outlines over the physical room.
3. A floating **Rescan Surfaces** control panel that responds to hand rays with thumb-index pinch, direct fingertip poke, and the XREAL AURA compute puck trackpad.
4. Practical lessons from real-device `adb logcat` debugging covering Android XR, OpenXR, Unity UI, and `IL2CPP` edge cases that tutorials often skip.

## Start from a blank URP project

Starting cleanly comes down to two deliberate choices: choosing URP as the render pipeline and starting from a blank template.

### Choose URP over other Unity render pipelines

Unity offers three render pipelines: the Built-in Render Pipeline, URP, and the High Definition Render Pipeline. URP is the right target for Android XR for three reasons:

- **Built-in Render Pipeline deprecation**: Unity deprecates the Built-in Render Pipeline in Unity 6.5 and schedules it for removal in Unity 6.7.
- **Mobile GPU targets**: The High Definition Render Pipeline targets desktop and console GPUs rather than mobile Android XR chipsets.
- **Vulkan stereo features**: URP works well with tile-based mobile GPUs and supports key Android XR Vulkan features. Those include Single-Pass Instanced (multiview) stereo rendering, Foveated Rendering, and transparent alpha see-through and passthrough composition.

### Start blank instead of using a Mixed Reality template

Starting from a blank URP project maps every package, setting, and `GameObject` 1-to-1 to an actual Android XR requirement. When I audited Unity's Mixed Reality template (`com.unity.template.mixed-reality@3.0.0`), I ran into two specific issues that a blank project avoids:

- **Extra vendor plug-ins**: The template enables Meta Quest OpenXR features by default on Android.
- **Startup race conditions**: An early `Awake` method (execution order `-9999`) can permanently cache the wrong XR runtime before OpenXR finishes initializing. In addition, a hardcoded `WaitForSeconds(1f)` races the user's response to the `SCENE_UNDERSTANDING_COARSE` permission dialog.

Create a blank project from the Unity CLI with the following command (or in Unity Hub by selecting **New project > Universal 3D** and clearing **Unity Cloud**):

```bash
unity projects create Android-Unity-Spatial-Anchors \
  --output-dir ~/Projects \
  --editor-version 6000.6.3f1 \
  --template com.unity.template.urp-blank \
  --bare \
  --no-cloud
```

Passing `--bare` prevents the CLI from adding extra scaffolding packages you didn't request.

## Add the three-layer Unity Android XR package stack

If you come from mobile or web engineering, Unity's XR package architecture makes sense once you treat it as three stacked layers. The following table summarizes each direct dependency and its responsibility:

| Layer | Package | Version used | Responsibility |
| :--- | :--- | :--- | :--- |
| 1. Loader framework | `com.unity.xr.management` | `4.7.0` | Boots the selected XR plug-in at app launch (such as OpenXR on Android). Without it, Unity renders a flat 2D app. |
| 2. OpenXR runtime bridge | `com.unity.xr.openxr` | `1.18.0` | Implements the Khronos OpenXR standard for stereoscopic rendering, six degrees of freedom (6DoF) head tracking, session lifecycle, and standardized input profiles. |
| 3. Android XR extensions | `com.unity.xr.androidxr-openxr` | `1.4.0` | Exposes Google's `XR_ANDROID_*` extensions (planes, passthrough and see-through blend modes, anchors, and related features) and bridges them into AR Foundation. |

Add those three entries to `Packages/manifest.json`, or install `com.unity.xr.androidxr-openxr` by name in **Window > Package Manager**:

```json
"com.unity.xr.androidxr-openxr": "1.4.0",
"com.unity.xr.management": "4.7.0",
"com.unity.xr.openxr": "1.18.0"
```

When Unity resolves `manifest.json`, Package Manager automatically pulls in the required transitive packages:

- `com.unity.xr.arfoundation` (`6.6.2`): High-level AR managers, including `ARSession`, `ARPlaneManager`, and `ARCameraManager`.
- `com.unity.xr.hands` (`1.9.0`): 26-joint articulated hand tracking (`XRHandSubsystem`) and `MetaAimHand`.
- `com.unity.xr.compositionlayers` (`2.6.0`): Hardware compositor layer support.
- `com.unity.xr.core-utils` (`2.6.0`): `XROrigin` and the Project Validation framework.
- `com.unity.inputsystem` (`1.20.0`): Already included in blank URP; provides `TrackedPoseDriver` and unified input devices.

Notice what's absent from this dependency list: no XR Interaction Toolkit, no vendor-locked Meta SDKs, and no sample scenes.

## Configure the project for Android XR

Project configuration splits into two parts: Android OS and build settings, followed by OpenXR feature selection.

### Set the Android XR build profile and player settings

In Unity 6.1 and higher, create and activate the official **Android XR** build profile by selecting **File > Build Profiles > Add Build Profile > Android XR > Switch Platform**. This profile targets `BuildTarget.Android` and defines the `UNITY_ANDROID_XR` scripting symbol.

Configure these required Android player settings:

- **Graphics API**: Set to `Vulkan` only. Android XR requires Vulkan for Single-Pass Instanced stereo rendering.
- **Minimum API Level**: Set to Android 8.0 (API level 26), the minimum supported on Unity 6.5 and 6.6.
- **Scripting Backend, Target Architectures, and Color Space**: Set to `IL2CPP`, `ARM64` (`arm64-v8a`), and `Linear`.
- **Application Entry Point**: Select `GameActivity`, Android's C++-backed activity for real-time XR apps.
- **Resizeable Activity**: Set to `true`. Android XR renders system permission prompts as floating 3D windows, and dialogs can fail without this flag.
- **Run In Background** (Run Without Focus): Set to `true`. This prevents the rendered scene from locking to head movement when an OS overlay or permission prompt takes focus.

### Enable required OpenXR features

In **Project Settings > XR Plug-in Management > Android**, select **OpenXR**. Under **OpenXR**, enable only the features this app uses.

Enable these core and AR features:

- **Android XR Support**
- **Android XR: Session**
- **Android XR: Camera (Passthrough)**: By default, OpenXR apps launch in opaque mode. On optical see-through wired XR glasses such as XREAL AURA, opaque mode triggers heavy lens dimming. Enable this feature, attach `ARCameraManager` to the camera, and set the camera background to transparent black `(0, 0, 0, 0)`. That combination switches the runtime to alpha blend mode so the physical room shows clearly behind your virtual meshes.
- **Android XR: Planes**: Enables `XR_ANDROID_trackables` for horizontal, vertical, and angled plane detection, along with semantic labels (`Table`, `WallFace`, `Floor`, and `Ceiling`).
- **Composition Layers Support**

Enable these hand and pointer input features:

- **Hand Interaction Profile** (`XR_EXT_hand_interaction`): Provides standard OpenXR aim ray, pinch, and poke poses.
- **Hand Tracking Subsystem** (`XR_EXT_hand_tracking`): Provides full 26-joint skeleton tracking and automatically adds `<uses-permission android:name="android.permission.HAND_TRACKING"/>` to `AndroidManifest.xml`. Set **Auto Start Subsystem** to `false` so the subsystem waits until the user grants the permission.
- **Meta Hand Tracking Aim** (`XR_FB_hand_tracking_aim`): Supported by the Android XR runtime as an additional aim and pinch source.
- **Android Mouse Interaction Profile** (`XR_ANDROID_mouse_interaction`): Exposes the XREAL AURA compute puck trackpad as a 3D pointer ray.
- **Oculus Touch Controller Profile**: Acts as a fallback for standard 6DoF controllers.

Run **OpenXR Project Validation** for Android and confirm zero errors and zero warnings before building the scene.

## Build the surface scanner scene (`SurfaceScanScene.unity`)

In a flat 3D game, your code moves the camera. In XR, the user's physical head moves the camera, and the engine maps physical room coordinates into Unity world space.

The entire scene fits into five root objects:

```text
SurfaceScanScene
├── Directional Light
├── AR Session                 (ARSession + ARInputManager)
├── XR Origin                  (XROrigin [Floor], ARPlaneManager [starts disabled], SurfaceScanController)
│   ├── Camera Offset
│   │   └── Main Camera        (SolidColor alpha=0, TrackedPoseDriver [<XRHMD>], ARCameraManager)
│   └── XR Pointer             (LineRenderer + XRPuckAndHandPointer)
├── EventSystem                (EventSystem + InputSystemUIInputModule)
└── ScanControlPanel           (World-Space Canvas + HeadFollowPanel + StatusText + RescanSurfacesButton)
```

Instead of importing a large interaction framework, I wrote four focused C# scripts.

### Gate scanning and rescanning on runtime permissions (`SurfaceScanController.cs`)

This scene requires two Android runtime permissions:

- `android.permission.SCENE_UNDERSTANDING_COARSE` for room planes
- `android.permission.HAND_TRACKING` for articulated hand joints

Two startup patterns keep initialization reliable:

1. **Keep `ARPlaneManager` disabled in the scene**: Request both permissions together with `Permission.RequestUserPermissions`. Enable `ARPlaneManager` with `PlaneDetectionMode.Horizontal | PlaneDetectionMode.Vertical | PlaneDetectionMode.NotAxisAligned` only after `SCENE_UNDERSTANDING_COARSE` is granted and `ARSession.state >= ARSessionState.Ready`. This avoids both the permission race and AR Foundation's one-shot `SubsystemLifecycleManager.OnEnable` race.
2. **Initialize `XRHandSubsystem` lazily**: Because **Auto Start Subsystem** is `false` on `HandTracking`, call `HandTracking.EnsureSubsystemInitialized` only after `HAND_TRACKING` is granted. Doing so prevents per-frame Android XR runtime errors while the permission dialog is open.

While implementing **Rescan Surfaces**, I inspected `AndroidOpenXRPlaneSubsystem.cs` inside `com.unity.xr.androidxr-openxr` and found an unexpected quirk:

```csharp
public override void Stop() {}
```

The `Stop` method is a no-op. Disabling and re-enabling `ARPlaneManager` doesn't clear tracked planes on Android XR. Instead, setting `requestedDetectionMode` to `PlaneDetectionMode.None` tells the `XR_ANDROID_trackables` provider to flush tracked planes. My rescan coroutine sets `PlaneDetectionMode.None`, waits two frames for removal events, hides overlays for `0.35` seconds for visible user feedback, and then re-enables `Horizontal | Vertical | NotAxisAligned`.

### Style semantic mesh overlays (`SurfacePlane.prefab` and `SurfaceMeshStyler.cs`)

Each detected surface instantiates `SurfacePlane.prefab`, which combines `ARPlane`, `ARPlaneMeshVisualizer`, `MeshFilter`, `MeshRenderer`, `MeshCollider`, `LineRenderer`, and `SurfaceMeshStyler`.

`ARPlaneMeshVisualizer` triangulates each plane's 2D polygon boundary into a Unity `Mesh` and draws a perimeter outline using a double-sided transparent URP Unlit material. `SurfaceMeshStyler` subscribes to `ARPlane.boundaryChanged` and applies color coding through `MaterialPropertyBlock` to avoid per-plane material allocations:

- **Cyan**: `Table`
- **Amber**: `WallFace` and vertical surfaces
- **Green**: Other horizontal or angled flat panels
- **Subtle blue-gray**: `Floor` and `Ceiling`

### Position the floating control panel (`HeadFollowPanel.cs`)

XR doesn't have 2D screen glass for a pinned heads-up display. Instead, `ScanControlPanel` uses a world-space `Canvas` scaled to `0.00075` (roughly `40.5 cm` by `18 cm`). It floats `0.85 m` in front of the user and `10 cm` below eye level. That distance is close enough to reach out and poke directly, and comfortable to target with a hand ray inside the optical field of view.

`HeadFollowPanel` applies a `42°` dead-zone and a distance drift threshold. The panel stays still while you look or aim at **Rescan Surfaces**. When you turn to scan another wall or walk across the room, it glides smoothly back in front of you.

### Read hands and compute puck input directly (`XRPuckAndHandPointer.cs`)

Rather than importing the XR Interaction Toolkit for a single button, `XRPuckAndHandPointer` reads OpenXR devices directly from Unity's Input System and `XRHandSubsystem`. It supports four input paths:

- **Dual-hand laser rays and thumb-index pinch**: Reads across `HandInteractionProfile`, `MetaAimHand`, and a 26-joint shoulder-ray fallback.
- **Direct fingertip poke**: Tracks `XRHandJointID.IndexTip` and `HandInteraction.pokePose` with `3.2 cm` enter and `5.5 cm` release hysteresis.
- **XREAL AURA compute puck and Android Mouse fallback**: Uses the trackpad ray and click button when hands are lowered.
- **Head-gaze fallback**: Activates when no hands, compute puck, or controllers are tracked.

## Build, deploy, and debug on XREAL AURA

Build the APK, install it over Android Debug Bridge (ADB), and cold-launch the activity from the terminal with these three commands:

```bash
# 1. Build the APK using the Android XR build profile
unity build ~/Projects/Android-Unity-Spatial-Anchors \
  --profile "Android XR" \
  --output ~/Projects/Android-Unity-Spatial-Anchors/Build/SurfaceScanner.apk \
  --android-export-type apk --no-tail --format json

# 2. Install onto connected XREAL AURA hardware (-g pre-grants declared permissions during dev)
adb install -r -g ~/Projects/Android-Unity-Spatial-Anchors/Build/SurfaceScanner.apk

# 3. Cold-launch the GameActivity entry point
adb shell am start -S -n com.codelab.androidxr.surfacescanner/com.unity3d.player.UnityPlayerGameActivity
```

On my first live deployment, the Vulkan stereo session (`1920 x 1200` per eye), alpha see-through mode, and surface plane scanning all booted on the first try. However, **Rescan Surfaces** didn't respond to hand input, and the pointer ray wouldn't move onto the button.

Inspecting `adb logcat` and the scene hierarchy uncovered five real-device bugs that are worth catching early in any Android XR Unity project.

### Five real-device traps on XREAL AURA

Each of these five issues showed up only on physical hardware and had a straightforward code or configuration fix.

#### Idle `AndroidMouseInteraction` takes priority over hand input on frame 1

My first pointer script checked `AndroidMouseInteraction` before `HandInteraction`. On XREAL AURA, `XR_ANDROID_mouse_interaction` reports a valid, tracked `aim` pose immediately at startup, even when nobody has touched the compute puck trackpad. It also holds its last pose until movement occurs. Checking it first turned the `HandInteraction` branch into unreachable code.

**Fix**: Prioritize tracked hands (`HandInteraction`, `MetaAimHand`, and `XRHandSubsystem`) first. Fall back to `AndroidMouseInteraction` only when no hands are tracked or when the compute puck click button is pressed.

#### `HAND_TRACKING` is omitted unless Hand Tracking Subsystem is enabled

`AndroidXRManifest.cs` injects `android.permission.HAND_TRACKING` into `AndroidManifest.xml` only when the **Hand Tracking Subsystem** OpenXR feature is enabled. Without that feature, `XRHandSubsystem` and `MetaAimHand` never activate.

**Fix**: Enable **Hand Tracking Subsystem** with **Auto Start Subsystem** set to `false`, and request `HAND_TRACKING` alongside `SCENE_UNDERSTANDING_COARSE`. Full 26-joint hand tracking and fingertip poke then activate without pre-permission log errors.

#### `RectTransform` pivot mismatch with `BoxCollider` center

The **Rescan Surfaces** button originally used a bottom-center UI pivot `(0.5, 0)`, so its visible rectangle spanned local `y = 0` to `64`. Meanwhile, its `BoxCollider` defaulted to `center = (0, 0, 0)`, spanning `y = -32` to `+32`. Half of the collider hung in empty space below the panel, leaving the top half of the button unclickable.

**Fix**: Set `RectTransform.pivot` to `(0.5, 0.5)` and center a `360 x 76 x 64` `BoxCollider` at `(0, 0, 0)` so raycasts and finger pokes match the visible button 1-to-1.

#### Detected `ARPlane` `MeshCollider` components block `Physics.Raycast`

Every detected surface plane creates a `MeshCollider` on Unity's `Default` layer -- the same layer as the floating button. Because `Physics.Raycast` stops at the nearest collider, any nearby table, wall, or plane silently intercepted the pointer ray.

**Fix**: Switch to `Physics.RaycastNonAlloc` and filter strictly for hits whose collider belongs to an interactable `Button` using `GetComponentInParent<Button>`. Detected room geometry can no longer block UI interaction.

#### `IL2CPP` strips `SphereCollider` when calling `CreatePrimitive`

For visual feedback, I initially spawned reticle and fingertip dots with `GameObject.CreatePrimitive(PrimitiveType.Sphere)` and immediately destroyed their colliders. On hardware, `adb logcat` reported the following error:

```text
E Unity : Can't add component because class 'SphereCollider' doesn't exist!
```

Because the scene referenced only `BoxCollider` and `MeshCollider`, `IL2CPP` stripped `SphereCollider` from the APK.

**Fix**: Replace `CreatePrimitive` with a 20-line procedural octahedron `Mesh` and a material cloned from the scene's URP Unlit border material. That change cleared every remaining error from `logcat`.

## Hardware verification on XREAL AURA

After applying all five fixes, rebuilding with zero errors and zero warnings, and deploying over USB ADB, `adb logcat` confirmed that every subsystem ran cleanly together on hardware:

```text
[SurfaceScan] HandTracking subsystem ready (running=True).
[XRPuckAndHandPointer] Active input -> HandExt:Left,HandExt:Right | pokes=2
[SurfaceScan] Started surface scan #1 (mode=Horizontal, Vertical, NotAxisAligned, sessionState=Ready, subsystemRunning=True).
[XRPuckAndHandPointer] Hovering button 'RescanSurfacesButton'
[XRPuckAndHandPointer] Clicked button 'RescanSurfacesButton' via HandExt:Left
[SurfaceScan] Rescan requested -> starting scan #2
[SurfaceScan] Scan #2 active.
```

Both hands track with dual laser rays, panel hit reticles, and fingertip indicators. Pinching or poking **Rescan Surfaces** clears existing overlays and starts a fresh room scan. When you lower your hands, the XREAL AURA compute puck trackpad takes over cleanly.

## Behind the scenes: building this app with Gemini

I built and debugged this walkthrough iteratively with Gemini rather than asking for a complete XR app in one shot. Keeping each prompt focused on one layer made it much clearer to verify every package, setting, and script on real hardware.

These are the exact prompts I used across the build and debugging loop:

**Start blank and document every step** *(excerpted from my session notes)*:

> "We're going to create a minimum Android XR app from first principles. Let's document every step that we take when building this app. Next, start from a blank Unity project. Then, let's add the OpenXR for Android (Unity) packages to the project."

**Ask why to learn the underlying stack**:

> "Tell me exactly what you did. Help me learn how to create an XR project from scratch."

**Specify the surface scanner scene**:

> "In this scene, we are going to scan the user's environment to detect surfaces. We want to detect tables, walls, flat panels. We then want to overlay a mesh on these surfaces. In this scene, we also want to include a button that allows for re-scanning the visual field for surfaces."

Three habits made this prompting loop pay off:

- **Scope one layer at a time**: Separating blank-project setup, OpenXR packages, and scene scripts kept the project focused on OpenXR rather than drifting toward legacy mobile ARCore packages or template scaffolding.
- **Ask why before moving on**: Short follow-up questions turned the session into a repeatable reference instead of another black box.
- **Feed real device symptoms back into the loop**: Reporting exact behavior from XREAL AURA alongside `adb logcat` output exposed the bugs I encountered better than guessing in the editor.

## Next in Part 2: Spatial Anchors

Because I built this project from first principles -- four small scripts, a minimal OpenXR feature set, and zero template black boxes -- I can trace every frame. That visibility runs all the way from the OpenXR Vulkan swapchain through `ARPlaneManager` and hand pinch events.

In Part 2, I'll enable **Android XR: AR Anchor** (`XR_ANDROID_trackables` and `ARAnchorManager`) on top of this same scene. That lets you place, inspect, and persist Spatial Anchors onto the tables, walls, and flat panels scanned here.
