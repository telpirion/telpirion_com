title: "Adding spatial anchors to a Unity Android XR app from first principles (Part 2)"
description:
    Extend the blank-project Unity 6 surface scanner with numbered surfaces, a
    world-space dropdown, and centered, plane-attached spatial anchors on XREAL
    AURA wired XR glasses.
slug: android-xr-spatial-anchors-unity-part-2
image: /images/blog-android-xr-spatial-anchors.jpg
state: published
date: 2026-12-15
tags:
- Android XR
- Unity
- OpenXR
- Spatial Anchors
- XREAL AURA
- C#

--------------------------------------------------------------------------------

*Extend the blank-project Unity 6 surface scanner with numbered surfaces, a world-space dropdown, and centered, plane-attached spatial anchors on XREAL AURA wired XR glasses.*

<span class="image main"><img src="/images/blog-android-xr-spatial-anchors.webp" alt="Isometric illustration of wired XR glasses connected via USB-C cable to a compute puck, pointing at a floating UI panel beside a translucent cyan table mesh with a centered octahedron spatial anchor pin and floating debug card" width="1344" height="756" decoding="async" /></span>

In [Part 1](/blog/android-xr-surface-scanner-unity-part-1), I built a minimal Android XR surface scanner from a blank Unity 6 (`6000.6.3f1`) Universal Render Pipeline (URP) project and deployed it to XREAL AURA wired XR glasses, powered by Android XR. That app detects tables, walls, and angled flat panels, draws color-coded overlays, and exposes a floating **Rescan Surfaces** button wired for hands-first input.

In Part 2, I build directly on that same project to attach a real spatial anchor to any scanned surface. Two quick updates from the Part 1 preview before getting started:

- **Feature name**: In `com.unity.xr.androidxr-openxr` `1.4.0`, the OpenXR feature is called **Android XR: Anchors** (`com.unity.openxr.feature.arfoundation-androidxr-anchor`), not **Android XR: AR Anchor**.
- **Scope**: This post covers creating, centering, and inspecting a plane-attached anchor during a live session. Persisting anchors across app restarts moves to Part 3.

By the end of this walkthrough, you have:

1. **Android XR: Anchors** enabled and `ARAnchorManager` gated on the same permission and session checks as `ARPlaneManager`.
2. Stable 1-based numbers on every scanned surface, listed in a `<None>`-default world-space dropdown.
3. A plane-attached `ARAnchor` placed at the geometric center of the selected `ARPlane`, using an area-weighted 2D shoelace polygon centroid (with an async freestanding fallback).
4. A floating `Added anchor` debug card and procedural octahedron pin parented directly to `ARAnchor.transform`, plus fixes for four Unity 6.6 and real-hardware snags.

I built and debugged this step iteratively alongside Gemini. If you want to follow the workflow, the behind-the-scenes section near the end includes the exact prompt I used.

## Enable Android XR: Anchors and gate startup

Open **Project Settings > XR Plug-in Management > Android > OpenXR** and enable **Android XR: Anchors** (`ARAnchorFeature`, feature ID `com.unity.openxr.feature.arfoundation-androidxr-anchor`). On Android XR, this feature is backed by the [`XR_ANDROID_trackables`](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html#XR_ANDROID_trackables) and [`XR_ANDROID_device_anchor_persistence`](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html#XR_ANDROID_device_anchor_persistence) OpenXR extensions.

Inspecting `ARAnchorFeature` and `AndroidOpenXRAnchorSubsystem` in `com.unity.xr.androidxr-openxr` `1.4.0` confirmed two useful capabilities: `supportsTrackableAttachments` is `true` and `supportsSynchronousAdd` is `true`. That means `ARAnchorManager.AttachAnchor` can bind an `ARAnchor` directly to a detected `ARPlane` trackable ID rather than placing an unattached point in space.

Add `ARAnchorManager` to your **XR Origin** `GameObject`, and keep it disabled in the scene just like `ARPlaneManager`. Both `AndroidOpenXRPlaneSubsystem` and `AndroidOpenXRAnchorSubsystem` require `android.permission.SCENE_UNDERSTANDING_COARSE` and `ARSession.state >= ARSessionState.Ready` before starting. Because AR Foundation's `SubsystemLifecycleManager.OnEnable` checks for a subsystem once without retrying, subscribe to `trackablesChanged` in `OnEnable` and wait for `ARSession.state >= ARSessionState.Ready` (up to 5 seconds) before enabling both managers.

Update `SurfaceScanController.cs` to handle deferred startup and assign stable 1-based numbers keyed by `TrackableId`:

```csharp
IEnumerator BeginScanningWhenReady()
{
    if (m_ScanStarted)
        yield break;

    m_ScanStarted = true;

    // Avoid the ARFoundation startup race where OnEnable() fires before ARSession / OpenXR
    // subsystems finish creating AndroidOpenXRPlaneSubsystem & AndroidOpenXRAnchorSubsystem.
    float waited = 0f;
    while (ARSession.state < ARSessionState.Ready && waited < 5f)
    {
        waited += Time.unscaledDeltaTime;
        yield return null;
    }

    m_PlaneManager.requestedDetectionMode = k_AllFlatSurfaces;
    m_PlaneManager.enabled = true;
    m_PlaneManager.SetTrackablesActive(true);

    if (m_AnchorManager != null)
    {
        m_AnchorManager.enabled = true;
        Debug.Log($"[SurfaceScan] ARAnchorManager enabled (subsystemRunning={m_AnchorManager.subsystem?.running}, supportsTrackableAttachments={m_AnchorManager.descriptor?.supportsTrackableAttachments}).");
    }

    Debug.Log($"[SurfaceScan] Started surface scan #{m_ScanGeneration} (mode={k_AllFlatSurfaces}, sessionState={ARSession.state}, subsystemRunning={m_PlaneManager.subsystem?.running}).");
    SyncNumberedSurfacesAndUI();
}
```

```csharp
void OnPlanesChanged(ARTrackablesChangedEventArgs<ARPlane> args)
{
    foreach (var removed in args.removed)
    {
        m_PlaneNumbers.Remove(removed.Key);
    }

    foreach (var plane in args.added)
    {
        AssignNumberAndStyle(plane);
    }

    foreach (var plane in args.updated)
    {
        AssignNumberAndStyle(plane);
    }

    if (!m_IsRescanning)
        SyncNumberedSurfacesAndUI();
}

void AssignNumberAndStyle(ARPlane plane)
{
    if (plane == null || !plane.gameObject.activeInHierarchy || plane.subsumedBy != null)
        return;

    if (!m_PlaneNumbers.TryGetValue(plane.trackableId, out int surfaceNum))
    {
        surfaceNum = m_NextSurfaceNumber++;
        m_PlaneNumbers[plane.trackableId] = surfaceNum;
    }

    if (plane.TryGetComponent<SurfaceMeshStyler>(out var styler))
    {
        styler.SetSurfaceNumber(surfaceNum);
    }
}
```

When `ARPlaneManager.trackablesChanged` reports newly added planes, record each `TrackableId` with a sequential 1-based surface number. Remove expired IDs on removal events, and reset the numbering during a surface rescan after toggling `PlaneDetectionMode.None`.

## Center and attach an anchor to a scanned surface

An `ARPlane` boundary isn't always a neat rectangle; it's an arbitrary 2D polygon in plane-local `(X, Z)` coordinates. To place an anchor cleanly in the middle of a table or wall, `SurfaceMeshStyler.ComputePlaneCenterLocal2D` computes an area-weighted 2D shoelace polygon centroid over `ARPlane.boundary`, falling back to the bounding-box midpoint when a polygon has fewer than three points, near-zero area, or a degenerate centroid (and to `ARPlane.centerInPlaneSpace` when no boundary exists yet):

```csharp
public static Vector2 ComputePlaneCenterLocal2D(ARPlane plane)
{
    if (plane == null)
        return Vector2.zero;

    var boundary = plane.boundary;
    if (!boundary.IsCreated || boundary.Length == 0)
        return plane.centerInPlaneSpace;

    float minX = float.MaxValue;
    float maxX = float.MinValue;
    float minY = float.MaxValue;
    float maxY = float.MinValue;

    for (int i = 0; i < boundary.Length; i++)
    {
        Vector2 p = boundary[i];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
    }

    Vector2 bboxCenter = new Vector2((minX + maxX) * 0.5f, (minY + maxY) * 0.5f);

    if (boundary.Length < 3)
        return bboxCenter;

    // Shoelace formula for polygon centroid (exact center of mass along surface X and Y axes).
    double twiceArea = 0.0;
    double cx = 0.0;
    double cy = 0.0;

    for (int i = 0; i < boundary.Length; i++)
    {
        Vector2 p0 = boundary[i];
        Vector2 p1 = boundary[(i + 1) % boundary.Length];
        double cross = (double)p0.x * p1.y - (double)p1.x * p0.y;
        twiceArea += cross;
        cx += (p0.x + p1.x) * cross;
        cy += (p0.y + p1.y) * cross;
    }

    if (System.Math.Abs(twiceArea) < 1e-6)
        return bboxCenter;

    float inv = (float)(1.0 / (3.0 * twiceArea));
    Vector2 centroid = new Vector2((float)cx * inv, (float)cy * inv);

    // Sanity-clamp to the polygon's bounding box in case of degenerate self-intersecting edges.
    if (centroid.x < minX || centroid.x > maxX || centroid.y < minY || centroid.y > maxY)
        return bboxCenter;

    return centroid;
}
```

Once you have that centered `Pose`, attach an `ARAnchor` directly to the selected `ARPlane` with `ARAnchorManager.AttachAnchor`, fall back to `ARAnchorManager.TryAddAnchorAsync` if attachment returns `null`, and parent your visual object directly under `ARAnchor.transform` at local `(0, 0, 0)`:

```csharp
if (m_AnchorManager != null && m_AnchorManager.enabled && m_AnchorManager.subsystem != null && m_AnchorManager.subsystem.running)
{
    // Preferred Android XR path: attach the spatial anchor directly to the ARPlane trackable.
    ARAnchor anchor = m_AnchorManager.AttachAnchor(plane, centeredPose);
    if (anchor != null)
    {
        AttachDisplayToAnchor(anchor, plane, surfaceNum, surfaceType, localCenter2D, attachedToPlane: true, isHorizontal: isHorizontal);
        return;
    }

    Debug.LogWarning($"[SurfaceScan] AttachAnchor returned null for Surface #{surfaceNum}; attempting async TryAddAnchorAsync fallback.");
    CreateWorldAnchorFallbackAsync(plane, surfaceNum, surfaceType, centeredPose, localCenter2D, isHorizontal);
    return;
}
```

```csharp
async void CreateWorldAnchorFallbackAsync(
    ARPlane plane,
    int surfaceNum,
    string surfaceType,
    Pose centeredPose,
    Vector2 localCenter2D,
    bool isHorizontal)
{
    var result = await m_AnchorManager.TryAddAnchorAsync(centeredPose);
    if (this == null || !isActiveAndEnabled)
        return;

    if (result.status.IsSuccess() && result.value != null)
    {
        AttachDisplayToAnchor(result.value, plane, surfaceNum, surfaceType, localCenter2D, attachedToPlane: false, isHorizontal: isHorizontal);
    }
    else
    {
        Debug.LogError($"[SurfaceScan] Failed to create anchor on Surface #{surfaceNum}: status={result.status}");
        SetStatus($"Failed to create anchor on Surface #{surfaceNum} ({result.status}).");
    }
}
```

```csharp
var displayGo = new GameObject($"SpatialAnchorDisplay_Surface_{surfaceNum}");
displayGo.transform.SetParent(anchor.transform, false);
displayGo.transform.localPosition = Vector3.zero;
displayGo.transform.localRotation = Quaternion.identity;
```

Anchor tracking consumes system resources. Call `ARAnchorManager.TryRemoveAnchor` whenever you replace an anchor, switch the dropdown back to `<None>`, or start a fresh surface rescan.

## Display anchor data and update the floating panel

With anchor placement wired up, three small scene additions make it verifiable on glasses:

- **Anchor debug display (`SpatialAnchorDisplay.cs`)**: Attach a compact world-space `Added anchor` card (showing live world coordinates and tracking data) alongside a procedural octahedron pin, parented directly to `ARAnchor.transform` at local `(0, 0, 0)`. OpenXR then drives its world pose continuously. Using a procedural mesh avoids calling `GameObject.CreatePrimitive`, which hits `IL2CPP` stripping of `SphereCollider` as noted in Part 1.
- **Numbered-surface selector (`AnchorSurfaceDropdown`)**: Add a world-space `UnityEngine.UI.Dropdown` to `ScanControlPanel` that defaults to `<None>` and lists every numbered surface (for example, `#3 - Table` and `#4 - Floor`). Bind `onValueChanged` so index `0` removes the current anchor and any other index places a centered anchor on the selected `ARPlane`.
- **Broader pointer filtering (`XRPuckAndHandPointer.cs`)**: Generalize the pointer filter from `Button` alone to `Selectable` (`Button`, `Dropdown`, and `Toggle`) across `Physics.RaycastNonAlloc` and `Physics.OverlapSphereNonAlloc`. That keeps `ARPlane` `MeshCollider` components out of the way while letting hand rays, pinches, and direct pokes open and select dropdown rows.

## Four snags from Unity 6.6 and real hardware

Building and running this update on XREAL AURA turned up four practical issues worth catching early.

### Live plane updates close an open `Dropdown` mid-selection

`ARPlaneManager` emits `trackablesChanged` continuously as planes refine. Rebuilding `Dropdown.options` while the list is open closes the menu before you can pick an item. Unlike `TMP_Dropdown`, `UnityEngine.UI.Dropdown` doesn't expose an `IsExpanded` property.

**Fix**: Check `dropdown.transform.Find("Dropdown List") != null` before rebuilding `Dropdown.options`. Defer updates while the list is open, and restore the active index with `SetValueWithoutNotify` once the user closes it.

### Cloned `Dropdown` rows need colliders and a forward offset

At runtime, Unity clones each visible row inside `Dropdown List` from the `Template` subtree. Without colliders on those cloned `Toggle` items, hand rays pass right through them. In addition, an unshifted dropdown menu can intersect sibling controls on the same world-space canvas.

**Fix**: Add centered `BoxCollider` components to the item `Toggle` inside `Template`, and move `Template` forward toward the viewer by `2.1 cm` (`z = -28` in panel-local units) so expanded rows render cleanly in front of **Rescan Surfaces**.

### `TryAddAnchorAsync` returns `Awaitable<Result<ARAnchor>>`

In AR Foundation 6.6 on Unity 6, `ARAnchorManager.TryAddAnchorAsync` returns Unity 6's `Awaitable<Result<ARAnchor>>`. Code that polls `IsCompleted` fails to compile.

**Fix**: Use `await` inside an `async` method, and inspect `result.status.IsSuccess()` before reading `result.value`.

### `FindFirstObjectByType` is obsolete in Unity 6.6

Unity `6000.6` marks `Object.FindFirstObjectByType<T>` obsolete.

**Fix**: Replace calls with `Object.FindAnyObjectByType<T>` whenever deterministic ordering isn't required.

## Hardware verification on XREAL AURA

After resolving those four issues, **OpenXR Project Validation** reported zero errors and zero warnings. `SurfaceScanner.apk` (`37 MB`) built in 1 minute 45 seconds using Unity CLI `1.0.1` and launched over USB Android Debug Bridge (ADB) in `243 ms` with zero script errors or warnings.

The following `adb logcat` output shows the full end-to-end flow on XREAL AURA -- opening the dropdown with a right-hand pinch, hovering from `#4 - Floor` to `#3 - Table`, selecting the table, and creating a plane-attached anchor at its center:

```text
[SurfaceScan] ARAnchorManager enabled (subsystemRunning=True, supportsTrackableAttachments=True).
[XRPuckAndHandPointer] Toggled Dropdown 'AnchorSurfaceDropdown' (expanded=False -> True) via HandExt:Right
[XRPuckAndHandPointer] Hovering Toggle 'Item 4: #4 - Floor' -> 'Item 3: #3 - Table'
[XRPuckAndHandPointer] Selected Toggle 'Item 3: #3 - Table' via HandExt:Right
[SurfaceScan] Added anchor on Surface #3 (Table) | world=(-0.237, 1.045, 0.737) | localCenter=(0.036, -0.038) | attached=True
```

<!-- TODO: Add a captured XREAL AURA screenshot showing a numbered surface overlay (such as #3 - Table), the dropdown panel, and the centered Added anchor debug card with its octahedron pin. Keep the wired USB-C cable connecting XREAL AURA to the compute puck visible if including a photo of the hardware itself. -->

## Behind the scenes: the Gemini prompt I used

Continuing the iterative workflow from Part 1, I used one focused prompt in Gemini to scope the anchor feature and give myself an unmistakable visual test harness on hardware:

> "Next part of this exploration: create a spatial anchor! Enhance the current project so scanned surfaces are numbered, add a `<None>`-default drop-down of scanned surfaces, and attach a centered 'Added anchor' debug card with coordinates/data to the selected surface."

Two details made that prompt effective:

- **Building in an explicit test harness**: Asking for numbered surfaces, a `<None>` default, and a debug card showing live coordinates meant I could verify `attached=True` placement immediately on XREAL AURA instead of guessing where an invisible anchor landed.
- **Keeping the increment tight**: Adding one new subsystem (`ARAnchorManager`) onto a working surface scanner kept every resulting snag isolated to dropdown refreshes, collider geometry, and Unity 6.6 APIs.

## Next in Part 3: persisting anchors across sessions

Right now, the app places and tracks a plane-attached anchor for the lifetime of a single session. In Part 3, I'll look at persisting anchors across app restarts using `XR_ANDROID_device_anchor_persistence` and AR Foundation's persistent anchor APIs.

## Useful links

For further reading on Android XR and Unity anchors, see the following documentation:

- [Unity OpenXR: Android XR Anchors](https://docs.unity3d.com/Packages/com.unity.xr.androidxr-openxr@1.4/manual/features/anchors.html)
- [AR Foundation Anchors](https://docs.unity3d.com/Packages/com.unity.xr.arfoundation@6.6/manual/features/anchors.html)
- [`XR_ANDROID_trackables` in the Khronos OpenXR 1.1 specification](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html#XR_ANDROID_trackables)
- [`XR_ANDROID_device_anchor_persistence` in the Khronos OpenXR 1.1 specification](https://registry.khronos.org/OpenXR/specs/1.1/html/xrspec.html#XR_ANDROID_device_anchor_persistence)
- [Spatial anchors design guidance](https://developer.android.com/design/ui/xr/guides/spatial-anchor)
