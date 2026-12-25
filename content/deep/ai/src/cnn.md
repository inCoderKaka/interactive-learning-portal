=== convolution-basics
blurb: What a convolution computes, why weight sharing and locality suit images, output-size arithmetic with padding and stride, channels and parameter counts, pooling, receptive fields, and 1×1 and depthwise-separable convolutions.
signals: "Compute the output shape and parameter count of this conv layer" | "Why CNNs instead of MLPs for images?" | "Implement 2-D convolution" (ML coding) | Receptive-field questions in vision design
widgets: convolution, receptive-field
prereq: mlp-activations

--- lesson
:::words
- **Kernel** (filter): a small grid of weights (e.g. 3×3) slid across the image.
- **Convolution**: at each position, multiply the kernel with the patch under it and sum: one output number per position.
- **Feature map**: the grid of outputs for one kernel; a layer with 64 kernels produces 64 feature maps (**channels**).
- **Stride**: how many pixels the kernel jumps each step.
- **Padding**: extra border pixels (usually zeros) so the output keeps the input's size.
- **Pooling**: shrinking a feature map by taking the max or average over small windows.
- **Receptive field**: the region of the original image that affects one output value.
- **Weight sharing**: the same kernel weights are used at every position.
:::

## The problem in plain words

A 224×224 colour image has 150,528 numbers. A fully connected layer with 1,000 units would need 150 million weights, and would have to learn "cat ear" separately for every position in the image. Images have structure that a smarter layer can exploit: nearby pixels matter together (**locality**), and a pattern means the same thing wherever it appears (**translation equivariance**). Convolution builds both in: small kernels look at local patches, and the same kernel slides everywhere. Fewer parameters, better generalisation.

:::eli5
A detective with a small magnifying glass that only spots one thing, say a vertical edge, slides it over every part of a photo and marks where it lights up. Many detectives, each with their own glass (edges, corners, colours), make many maps. The next layer's detectives look at those maps for bigger patterns: eyes, wheels, then faces and cars.
:::

## The operation

For a single-channel input $X$ and a $k \times k$ kernel $W$:

$$Y[i, j] = \sum_{u=0}^{k-1}\sum_{v=0}^{k-1} W[u, v]\, X[i + u, j + v] + b$$

(Strictly this is cross-correlation; deep-learning libraries call it convolution.) Slide the kernel and watch each output cell form; try an edge detector and a blur:

[[widget:convolution]]

With $C_{\text{in}}$ input channels, each kernel is $k \times k \times C_{\text{in}}$ and sums over all channels; a layer with $C_{\text{out}}$ kernels outputs $C_{\text{out}}$ channels.

**Parameters**: $k \cdot k \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}$. A 3×3 conv from 64 to 128 channels: $3 \cdot 3 \cdot 64 \cdot 128 + 128 = 73{,}856$, regardless of image size.

**Output size** (per spatial dimension), with input $n$, kernel $k$, padding $p$, stride $s$:

$$n_{\text{out}} = \left\lfloor\frac{n + 2p - k}{s}\right\rfloor + 1$$

"Same" padding for stride 1 is $p = (k - 1)/2$ (1 for a 3×3). Example: $224$, $k = 7$, $p = 3$, $s = 2$ → $\lfloor 223/2 \rfloor + 1 = 112$ (ResNet's first layer).

**Compute**: about $2 \cdot k^2 \cdot C_{\text{in}} \cdot C_{\text{out}} \cdot H_{\text{out}} \cdot W_{\text{out}}$ FLOPs. Convolutions are cheap in parameters but expensive in compute at high resolution.

## Pooling and downsampling

**Max pooling** (2×2, stride 2) keeps the strongest response in each window, halving height and width; it adds a little invariance to small shifts. **Average pooling** smooths; **global average pooling** averages each whole feature map to one number before the classifier (replacing huge fully connected layers). Modern networks often downsample with **strided convolutions** instead of pooling.

## Receptive field

Each output of a 3×3 conv sees 3×3 input pixels; stack two and each output sees 5×5; three → 7×7. With stride or pooling, receptive fields grow much faster: each downsampling multiplies how far later layers "see". Recurrence: $r_l = r_{l-1} + (k_l - 1)\cdot j_{l-1}$, where $j$ is the product of the previous strides. Explore how stacking and striding grow it:

[[widget:receptive-field]]

Two stacked 3×3 convs have the receptive field of one 5×5 but fewer parameters ($2 \cdot 9 = 18$ vs $25$ per channel pair) and an extra non-linearity: the VGG insight.

## Special convolutions

- **1×1 convolution**: mixes channels at each pixel without looking at neighbours: a per-pixel dense layer. Used to shrink or expand channels cheaply (bottlenecks in ResNet, Inception).
- **Depthwise separable**: a $k \times k$ conv per channel (depthwise), then a 1×1 to mix channels (pointwise). Cost ratio versus a standard conv is about $1/C_{\text{out}} + 1/k^2$: 8–9× cheaper for 3×3. The basis of MobileNet and EfficientNet for phones.
- **Dilated (atrous)**: spaces the kernel's taps apart to grow the receptive field without more parameters or downsampling (segmentation, WaveNet audio).
- **Transposed convolution**: learnable upsampling (segmentation decoders, GAN generators); can cause checkerboard artefacts, so resize-then-conv is often preferred.
- **Grouped convolution**: channels split into groups convolved separately (ResNeXt).

## Equivariance and invariance

Convolution is **translation-equivariant**: shift the input and the feature maps shift the same way. Pooling and global averaging make the final prediction approximately **translation-invariant**. CNNs are **not** naturally invariant to rotation or scale: data augmentation (random crops, flips, scale jitter, rotations) teaches that.

## Interview angles

- Compute output shapes and parameter counts out loud for each layer.
- "Why CNN over MLP for images?" Locality and weight sharing: far fewer parameters, translation equivariance, hierarchical features.
- "Implement conv2d in NumPy." Pad, loop over output positions (or use an im2col reshape and one matrix multiply), sum over channels, add bias, handle stride.
- "Make it run on a phone." Depthwise separable convolutions, fewer channels, quantisation.

--- revise
### Operation
? Conv layer parameter count? :: k·k·C_in·C_out + C_out.
? Output size formula? :: ⌊(n + 2p − k)/s⌋ + 1.
? Same padding for a 3×3 stride-1 conv? :: p = 1.
? Conv FLOPs? :: ≈ 2·k²·C_in·C_out·H_out·W_out.
? Why do libraries' "convolutions" differ from maths? :: They compute cross-correlation (no kernel flip).

### Structure
? Two inductive biases of CNNs? :: Locality and translation equivariance via weight sharing.
? Max pooling 2×2 stride 2 does? :: Halves height and width, keeps the strongest response.
? Global average pooling? :: Average each feature map to one value before the classifier.
? Receptive field of three stacked 3×3 convs (stride 1)? :: 7×7.
? Why two 3×3 instead of one 5×5? :: Same receptive field, fewer parameters, extra non-linearity.

### Variants
? 1×1 convolution? :: Mixes channels per pixel; cheap channel reduction/expansion.
? Depthwise separable conv saving? :: ≈ 1/C_out + 1/k² of the cost: ~8–9× cheaper for 3×3.
? Dilated convolution? :: Spaced taps: larger receptive field without downsampling.
? Are CNNs rotation-invariant? :: No: use augmentation.

--- notes
## Conv
Y[i,j] = ΣΣ W[u,v]X[i+u,j+v] + b (cross-correlation).
Params k²·C_in·C_out + C_out (3×3, 64→128: 73,856). Size-independent.
n_out = ⌊(n + 2p − k)/s⌋ + 1. Same pad p = (k−1)/2. 224, k7, p3, s2 → 112.
FLOPs ≈ 2k²·C_in·C_out·H_out·W_out.
## Pool
Max 2×2/2 halves H, W; small shift invariance. Avg. Global avg pool → classifier. Strided conv alternative.
## Receptive field
Stack 3×3: 3, 5, 7. r_l = r_{l−1} + (k−1)·jump. Strides/pools multiply growth.
Two 3×3 = one 5×5 field, 18 vs 25 weights, extra ReLU (VGG).
## Special
1×1: channel mixing (bottlenecks). Depthwise separable: ~1/C_out + 1/k² cost (MobileNet).
Dilated: wide field, no downsample. Transposed: learnable upsample (checkerboard). Grouped (ResNeXt).
## Symmetry
Equivariant to translation; pooling → approx invariant. Not rotation/scale → augment.

--- doubts
Q: If convolution layers have so few parameters, why are CNNs slow?
A: Parameters are reused at every position, so compute scales with image area. A 3×3, 64→64 conv has only 37k weights but on a 224×224 map costs about $2 \cdot 9 \cdot 64 \cdot 64 \cdot 224^2 \approx 3.7$ GFLOPs. Compute, not parameter count, dominates vision models' cost.

Q: Is "convolution" in a CNN the same as the mathematical convolution?
A: Not quite: the mathematical version flips the kernel; CNN libraries don't. Since the kernel is learned, it makes no difference: the network would just learn the flipped kernel.

Q: Why did fully connected layers disappear from the ends of CNNs?
A: Global average pooling gives one number per channel and then a single linear layer suffices. Big fully connected layers on flattened feature maps (as in VGG, with over 100M parameters) overfit and tie the network to one input size.

Q: Do I still need CNNs now that vision transformers exist?
A: Often yes. CNNs need less data (their inductive biases help), are efficient on edge devices, and remain strong; vision transformers win at large data scale. Hybrid models (ConvNeXt modernised CNNs; convolutional stems for ViTs) mix both.

--- exercises
[estimate] An input of 32×32×3 goes through conv 3×3/64 (pad 1) → max pool 2×2 → conv 3×3/128 (pad 1) → max pool 2×2 → global average pool → linear to 10. Give each output shape and the total parameters.
A: 32×32×64 (params 1,792) → 16×16×64 → 16×16×128 (params 73,856) → 8×8×128 → 128 → 10 (params 1,290). Total ≈ 76,938.

[design] Implement a single-channel 2-D convolution with stride and padding in NumPy, then describe how to make it fast.
A: Pad with `np.pad(X, p)`; output size from the formula; loop over output positions `i, j`: `Y[i, j] = (Xp[i*s:i*s+k, j*s:j*s+k] * W).sum() + b`. Fast version: **im2col**: build a matrix whose rows are flattened patches (`np.lib.stride_tricks.sliding_window_view`), then one matrix multiply with the flattened kernels handles all channels and output channels at once.

[choose] You must run an image classifier on a low-end phone at 30 frames per second. What architectural choices?
A: A MobileNet/EfficientNet-style network: depthwise separable convolutions, inverted residual bottlenecks with 1×1 expand/project, small input resolution (e.g. 160–224), width multipliers to cut channels, and int8 quantisation; consider distilling from a larger model to recover accuracy. Measure latency on the device, not FLOPs alone.

--- pitfalls
- Forgetting padding when computing output sizes
- Counting parameters but ignoring compute at high resolution
- Expecting rotation or scale invariance without augmentation
- Huge fully connected layers after flattening instead of global pooling
- Transposed convolutions causing checkerboard artefacts

--- quiz
Q: Input 64×64, kernel 5, padding 0, stride 1. Output size?
- 64
- *60
- 59
- 32
W: (64 + 0 − 5)/1 + 1 = 60.

Q: Parameters in a 3×3 conv from 32 to 64 channels with bias?
- 576
- 18,432
- *18,496
- 2,048
W: 3·3·32·64 + 64.

Q: Main purpose of a 1×1 convolution?
- Enlarge the receptive field
- *Mix and resize channels cheaply at each pixel
- Downsample the image
- Add rotation invariance
W: It's a per-pixel linear layer across channels.

Q: Why are depthwise separable convolutions used in mobile models?
- More accuracy
- *Much less compute and fewer parameters for similar accuracy
- They need no training
- They are rotation-invariant
W: Splitting spatial and channel mixing cuts cost ~8–9× for 3×3.

--- sources
- course :: CS231n: Convolutional Neural Networks :: Stanford :: https://cs231n.github.io/convolutional-networks/
- article :: A guide to convolution arithmetic for deep learning :: Dumoulin, Visin (2016) :: https://arxiv.org/abs/1603.07285
- paper :: MobileNets: Efficient Convolutional Neural Networks for Mobile Vision :: Howard et al., Google (2017) :: https://arxiv.org/abs/1704.04861
- article :: Computing Receptive Fields of Convolutional Neural Networks :: Araujo, Norris, Sim (Distill 2019) :: https://distill.pub/2019/computing-receptive-fields/

=== cnn-architectures
blurb: The architectures that shaped vision and the idea each introduced: LeNet, AlexNet, VGG, Inception, ResNet and its bottleneck blocks, DenseNet, MobileNet and EfficientNet scaling, ConvNeXt, and Vision Transformers, plus transfer learning in practice.
signals: "Why did ResNet work?" | "Design an image model for X" | "Train a classifier with 2,000 labelled images" (transfer learning) | "CNN or ViT?"
widgets: resnet-block
prereq: convolution-basics, init-normalisation

--- lesson
:::words
- **Architecture**: the arrangement of layers in a network.
- **Backbone**: the feature-extracting part of a network, reused for many tasks.
- **ImageNet**: a 1.2-million-image, 1,000-class dataset whose yearly competition drove vision research 2010–2017.
- **Bottleneck block**: a residual block that shrinks channels with a 1×1 conv, does a 3×3 conv, then expands again.
- **Transfer learning**: starting from a model trained on a big dataset and adapting it to your task.
- **Vision Transformer (ViT)**: a transformer applied to image patches treated as tokens.
:::

## The problem in plain words

Over a decade, a handful of designs took image classification error on ImageNet from about 26% to under 3%, and each added one idea that now appears everywhere: going deeper with small kernels, multi-scale branches, residual shortcuts, efficient scaling, attention. You don't need to memorise every layer, but you should know what each family contributed, and how to pick and adapt a backbone for a real task.

:::eli5
Like the history of cars: the first ones proved it could work, later ones added better engines, seat belts, lighter frames and fuel efficiency. Each innovation stuck, and today's cars contain all of them.
:::

## The family tree

| Model (year) | Key idea | Why it mattered |
|---|---|---|
| **LeNet-5** (1998) | Conv → pool → conv → pool → dense | Read cheques; the template for CNNs |
| **AlexNet** (2012) | Deep CNN on GPUs, ReLU, dropout, data augmentation | Cut ImageNet top-5 error from ~26% to ~15%; started the deep-learning boom |
| **VGG** (2014) | Only 3×3 convs, stacked deep (16–19 layers) | Simplicity; small kernels stacked beat big ones; ~138M parameters (heavy) |
| **GoogLeNet / Inception** (2014) | Parallel 1×1, 3×3, 5×5 branches with 1×1 bottlenecks | Multi-scale features cheaply; few parameters |
| **ResNet** (2015) | Residual connections $x + F(x)$, batch norm, bottlenecks | Trained 152 layers; ~3.6% top-5 error; residuals everywhere since |
| **DenseNet** (2017) | Each layer receives all previous feature maps | Feature reuse, parameter efficiency |
| **MobileNet** (2017–19) | Depthwise separable convs, inverted residuals | Phones and edge devices |
| **EfficientNet** (2019) | Compound scaling of depth, width and resolution together | Best accuracy per FLOP of its time |
| **ViT** (2020) | Image patches as tokens into a plain transformer | Beats CNNs with enough data; unified with NLP models |
| **ConvNeXt** (2022) | CNN modernised with transformer-era choices | Showed CNNs match ViTs when trained the same way |

## ResNet in detail

The observation: a 56-layer plain network had **higher training error** than a 20-layer one: not overfitting but an optimisation failure. Residual blocks let a layer default to the identity, so adding depth can't make things worse, and gradients flow through the shortcuts.

- **Basic block**: two 3×3 convs with BN and ReLU, plus the shortcut.
- **Bottleneck block** (ResNet-50+): 1×1 (reduce channels 4×) → 3×3 → 1×1 (expand), plus shortcut: cheaper than two 3×3 at the same width.
- When the shape changes (stride 2 or more channels), the shortcut uses a 1×1 strided conv ("projection").
- ResNet-50: ~25M parameters, ~4 GFLOPs per 224×224 image, still a standard baseline and backbone.

Toggle the shortcut on and off in a deep stack and watch the gradient reaching the first layer:

[[widget:resnet-block]]

## Scaling: EfficientNet's lesson

Making a network wider, deeper or using higher-resolution inputs each helps, then saturates. EfficientNet scales all three together with fixed ratios (depth $\alpha^\phi$, width $\beta^\phi$, resolution $\gamma^\phi$, with $\alpha\beta^2\gamma^2 \approx 2$ so FLOPs roughly double per step), giving a family from B0 (mobile) to B7.

## Vision Transformers

Split a 224×224 image into 16×16 patches (196 of them), flatten each and project it to a vector (a "patch embedding"), add position embeddings and a [CLS] token, and run a standard transformer encoder. ViTs have weaker built-in assumptions than CNNs (no locality or weight sharing beyond the patch embedding), so they need **more data** (they shone when pretrained on 300M images, JFT) or strong augmentation and distillation (DeiT). In return they scale better and connect directly to multimodal models (vit-clip page). Variants: Swin (shifted local windows, hierarchical), hybrid convolutional stems.

## Transfer learning in practice

With a few thousand labelled images, never train from scratch:

1. Take a pretrained backbone (ResNet-50, EfficientNet, ConvNeXt, ViT, or a self-supervised model such as DINOv2 / CLIP's image encoder).
2. Replace the classification head with one for your classes.
3. **Little data or very similar domain**: freeze the backbone and train the head (or use the backbone's embeddings with logistic regression: a "linear probe").
4. **More data or a different domain** (medical scans, satellite images): fine-tune everything with a small learning rate (e.g. 10× smaller for the backbone), possibly unfreezing gradually from the top.
5. Use the backbone's expected preprocessing (input size, normalisation constants), and augment.

Low layers learn generic edges and textures that transfer almost anywhere; high layers are more task-specific.

## Choosing a vision model today

- Edge/mobile, strict latency: MobileNetV3, EfficientNet-Lite, quantised.
- Server classification with moderate data: ConvNeXt or EfficientNetV2 fine-tuned; or a ViT pretrained with strong self-supervision.
- Embeddings for search and retrieval: CLIP/SigLIP or DINOv2 image encoders.
- Detection/segmentation: backbones above inside detectors (next page).

## Interview angles

- "Why does ResNet work?" Identity shortcuts: deeper can't be worse; gradient highway; learn residual corrections.
- "Classifier with 2,000 images?" Pretrained backbone, linear probe first, then fine-tune with low LR and augmentation; measure per-class.
- "CNN vs ViT?" CNNs have locality and translation biases (data-efficient, edge-friendly); ViTs scale better with data and unify with text models.

--- revise
### History
? AlexNet's contributions? :: GPUs, ReLU, dropout, augmentation; ImageNet error ~26% → ~15%.
? VGG's idea? :: Stack small 3×3 convolutions deep.
? Inception's idea? :: Parallel multi-scale branches with 1×1 bottlenecks.
? EfficientNet's idea? :: Compound scaling of depth, width and resolution together.
? ConvNeXt's lesson? :: Modernised CNNs match ViTs under the same training recipe.

### ResNet
? Problem ResNet solved? :: Deeper plain networks had higher training error (optimisation, not overfitting).
? Bottleneck block? :: 1×1 reduce → 3×3 → 1×1 expand, plus shortcut.
? Shortcut when shapes change? :: 1×1 strided projection convolution.
? ResNet-50 size? :: ~25M parameters, ~4 GFLOPs per 224² image.

### ViT and transfer
? ViT input? :: 16×16 patches projected to tokens + position embeddings + [CLS].
? Why do ViTs need more data? :: Weaker inductive biases than CNNs.
? Linear probe? :: Train only a linear classifier on frozen backbone features.
? Fine-tuning tips? :: Lower LR for backbone, augment, backbone's preprocessing, gradual unfreezing.

--- notes
## Timeline
LeNet 1998 (template) → AlexNet 2012 (GPU, ReLU, dropout; 26→15% top-5) → VGG 2014 (3×3 deep, 138M)
→ Inception 2014 (multi-branch, 1×1) → ResNet 2015 (residual, BN, 152 layers, 3.6%) → DenseNet 2017
→ MobileNet (depthwise, inverted residuals) → EfficientNet 2019 (compound scaling) → ViT 2020 → ConvNeXt 2022.
## ResNet
Plain 56 worse than 20 on training → optimisation. x + F(x): identity default + gradient highway.
Basic (3×3, 3×3). Bottleneck (1×1 ↓4×, 3×3, 1×1 ↑). Projection shortcut on shape change.
ResNet-50: 25M params, 4 GFLOPs.
## Scaling
Depth α^φ, width β^φ, resolution γ^φ; αβ²γ² ≈ 2.
## ViT
16×16 patches → linear embed + pos + [CLS] → transformer. Needs big data/strong aug (DeiT). Swin windows.
## Transfer
Pretrained backbone; new head. Small data: freeze/linear probe. More/different data: fine-tune low LR (backbone 10× lower).
Low layers generic, high layers specific. Use backbone preprocessing.
## Choose
Edge: MobileNetV3/EfficientNet-Lite + int8. Server: ConvNeXt/EfficientNetV2/ViT. Embeddings: CLIP/SigLIP/DINOv2.

--- doubts
Q: Why did deeper plain networks get worse even on training data?
A: Optimisation, not capacity: a deeper network can represent at least as much (extra layers could be identities), but SGD struggles to find that solution through many non-linear layers. Residual connections make the identity the easy default.

Q: Do I need to normalise my images the way the pretrained model expects?
A: Yes. A backbone trained with ImageNet mean/std normalisation and 224×224 inputs sees a shifted distribution otherwise, which can hurt accuracy noticeably. Use the preprocessing that ships with the weights.

Q: When should I fine-tune all layers instead of just the head?
A: When you have enough data (tens of thousands of images) or your domain differs a lot from the pretraining data (X-rays, satellite imagery, microscopy). With little data and a similar domain, training only the head avoids overfitting.

--- exercises
[estimate] A ResNet bottleneck block works at 256 channels with a 64-channel bottleneck. Compare its parameters with a basic block of two 3×3 convs at 256 channels.
A: Bottleneck: $1\cdot1\cdot256\cdot64 + 3\cdot3\cdot64\cdot64 + 1\cdot1\cdot64\cdot256 = 16{,}384 + 36{,}864 + 16{,}384 \approx 69.6$K. Basic: $2 \times 3\cdot3\cdot256\cdot256 \approx 1.18$M. The bottleneck is about 17× cheaper.

[design] You have 3,000 labelled photos of 12 kinds of manufacturing defects. Plan the model.
A: Start with a linear probe on frozen DINOv2 or ConvNeXt features to get a baseline in an hour. Then fine-tune the full backbone with a low learning rate, heavy but label-preserving augmentation (flips, crops, colour and lighting jitter; no transformations that hide defects), class-balanced sampling if classes are imbalanced, and stratified cross-validation. Evaluate per-class recall, since a missed defect matters more than a false alarm; check errors with saliency maps; collect more data for confused classes.

[choose] CNN or ViT for a vision feature trained on 50 million images and served on GPUs?
A: With 50M images, a ViT (or a hybrid) is a good choice: it scales well with data, benefits from transformer tooling, and produces embeddings that pair with text models. A modern CNN (ConvNeXt) is competitive too; decide by benchmarking accuracy and latency at your target resolution.

--- pitfalls
- Training from scratch with small datasets
- Using a pretrained model without its preprocessing
- Fine-tuning the whole backbone with a large learning rate
- Choosing ViT for small data without strong augmentation or pretraining
- Comparing architectures by parameter count instead of FLOPs and latency

--- quiz
Q: What made ResNet trainable at 152 layers?
- Dropout
- Larger kernels
- *Residual (identity shortcut) connections
- Max pooling
W: Shortcuts provide an identity default and gradient path.

Q: What does EfficientNet scale together?
- Learning rate and batch size
- *Depth, width and input resolution
- Kernel size and stride
- Dropout and weight decay
W: Compound scaling balances all three.

Q: How does a ViT turn an image into tokens?
- One token per pixel
- *Split into fixed-size patches, flatten and linearly project each
- Run a CNN first, always
- Use word embeddings
W: 16×16 patches are the usual choice.

Q: With 1,500 images in a domain similar to ImageNet, the best first step is?
- Train a ViT from scratch
- *Linear probe or head-only fine-tuning on a pretrained backbone
- Train VGG from scratch
- Use k-means on pixels
W: Pretrained features plus a small head avoids overfitting.

--- sources
- paper :: ImageNet Classification with Deep Convolutional Neural Networks (AlexNet) :: Krizhevsky, Sutskever, Hinton (2012) :: https://papers.nips.cc/paper/4824-imagenet-classification-with-deep-convolutional-neural-networks
- paper :: Deep Residual Learning for Image Recognition :: He et al. (CVPR 2016) :: https://arxiv.org/abs/1512.03385
- paper :: EfficientNet: Rethinking Model Scaling for CNNs :: Tan, Le, Google (2019) :: https://arxiv.org/abs/1905.11946
- paper :: An Image is Worth 16x16 Words (ViT) :: Dosovitskiy et al., Google (2020) :: https://arxiv.org/abs/2010.11929

=== detection-segmentation
blurb: Beyond classification: object detection (bounding boxes, IoU, anchors, two-stage Faster R-CNN versus one-stage YOLO/SSD, non-maximum suppression, mAP), DETR-style set prediction, and semantic, instance and panoptic segmentation with U-Net and Mask R-CNN.
signals: "Implement IoU and NMS" (ML coding) | "Design a system to detect products on shelves / people in video" | "What is mAP@0.5:0.95?" | Self-driving, retail, photos and video moderation designs
widgets: iou-nms
prereq: cnn-architectures

--- lesson
:::words
- **Object detection**: finding objects in an image and drawing a box around each, with a class label and a confidence.
- **Bounding box**: a rectangle given by corners $(x_1, y_1, x_2, y_2)$ or centre, width and height.
- **IoU** (intersection over union): overlap of two boxes divided by the area they cover together.
- **Anchor**: a pre-set reference box the model adjusts instead of predicting boxes from nothing.
- **NMS** (non-maximum suppression): removing duplicate boxes for the same object, keeping the most confident.
- **mAP**: mean average precision, the standard detection accuracy metric.
- **Semantic segmentation**: a class for every pixel. **Instance segmentation**: a separate mask for each object. **Panoptic**: both.
:::

## The problem in plain words

Classification answers "is there a dog?". Real products need "where are the dogs, how many, and which pixels belong to each?": counting shelf items, blurring faces in Street View, finding pedestrians for a car, cutting a person out of a photo. Detection and segmentation add **localisation** to recognition. ML-coding rounds love IoU and NMS because they're short, precise and full of edge cases; vision design rounds expect you to choose between detector families and explain mAP.

:::eli5
Classification is saying "this photo has a cat". Detection is pointing at the cat with a rectangle. Segmentation is colouring in exactly the cat's pixels with a highlighter. NMS is the rule "if three people point at the same cat, keep only the most confident finger".
:::

## IoU

$$\text{IoU}(A, B) = \frac{|A \cap B|}{|A \cup B|} = \frac{\text{inter}}{\text{area}_A + \text{area}_B - \text{inter}}$$

with intersection width $\max(0, \min(x_2^A, x_2^B) - \max(x_1^A, x_1^B))$ and likewise for height. IoU is 1 for identical boxes, 0 for disjoint ones. A detection usually counts as correct if IoU with a ground-truth box ≥ 0.5.

```python
def iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0
```

## Non-maximum suppression

Detectors propose many overlapping boxes per object. Greedy NMS, per class:

1. Sort boxes by confidence.
2. Take the highest, keep it.
3. Remove every remaining box with IoU > threshold (0.5) with it.
4. Repeat until none remain.

```python
def nms(boxes, scores, thr=0.5):
    order = sorted(range(len(boxes)), key=lambda i: -scores[i])
    keep = []
    while order:
        i = order.pop(0)
        keep.append(i)
        order = [j for j in order if iou(boxes[i], boxes[j]) <= thr]
    return keep
```

$O(n^2)$ worst case; vectorise the IoU of one box against all others with NumPy. Variants: **Soft-NMS** (decay overlapping scores instead of deleting, better for crowds), class-agnostic NMS. Click two boxes below to compare them, then move the threshold and step through:

[[widget:iou-nms]]

## Detector families

**Two-stage** (R-CNN → Fast R-CNN → **Faster R-CNN**): a **region proposal network** slides over the backbone's feature map and proposes ~2,000 likely object boxes using **anchors** (several sizes and aspect ratios per location); then each proposal's features are pooled (RoI Align) and classified and refined. Accurate, slower.

**One-stage** (**YOLO**, SSD, RetinaNet): predict classes and box offsets directly at every location of a feature grid, in one pass. Fast (real-time video). RetinaNet introduced **focal loss** to handle the enormous number of easy background locations. Modern YOLO versions are **anchor-free** (predict object centres and box sizes directly, like FCOS/CenterNet).

**Multi-scale features**: small and large objects need different resolutions; a **Feature Pyramid Network (FPN)** combines deep low-resolution features with shallow high-resolution ones, so small objects are detected on fine maps.

**DETR** (transformers): treat detection as **set prediction**: a fixed number of learned "object queries" attend to image features and each outputs a box or "no object"; training matches predictions to ground truth one-to-one (Hungarian matching), so **no anchors and no NMS**. Slower to train originally; improved by Deformable DETR, RT-DETR. Open-vocabulary detectors (OWL-ViT, Grounding DINO) detect classes named in text.

**Box regression losses**: smooth L1 on offsets, or IoU-based losses (GIoU, DIoU) that directly optimise overlap.

## Evaluation: mAP

For each class, sort detections by confidence; a detection is a true positive if it matches an unmatched ground-truth box with IoU ≥ threshold. Compute the precision–recall curve and its **average precision (AP)**; **mAP** averages AP over classes. COCO's headline metric, **mAP@[0.5:0.95]**, averages over IoU thresholds 0.5, 0.55, …, 0.95, rewarding tight boxes; **AP50** uses only 0.5. Also reported by object size (small/medium/large).

## Segmentation

- **Semantic segmentation**: classify every pixel (road, car, sky). Architectures: fully convolutional networks with an encoder–decoder; **U-Net** (skip connections from encoder to decoder to recover fine detail; dominant in medical imaging); DeepLab (dilated convolutions, multi-scale pooling). Loss: per-pixel cross-entropy, often plus **Dice loss** for small structures. Metric: mean IoU across classes.
- **Instance segmentation**: a mask per object; **Mask R-CNN** adds a small mask branch to Faster R-CNN.
- **Panoptic**: every pixel gets a class, and countable objects get instance IDs.
- **Promptable segmentation**: **SAM** (Segment Anything) segments any object from a point, box or text prompt; strong zero-shot tool for labelling.

## In system design

Typical questions: detect products on shelves, find faces/plates to blur, moderate images, count people in video. Points to raise: labelling cost (boxes cost several times more than image labels; masks more still; use SAM-assisted labelling), small objects (higher resolution, FPN, tiling large images), real-time constraints (one-stage, smaller backbone, TensorRT, int8), video (detect every N frames and **track** in between with a tracker such as SORT/ByteTrack), class imbalance, and evaluation per object size and condition (night, rain).

## Interview angles

- Implement IoU (with zero-overlap and zero-area cases) and NMS; vectorise.
- "Two-stage vs one-stage?" Accuracy vs speed; proposals + refinement vs dense single pass; focal loss for one-stage imbalance.
- "What does mAP@0.5:0.95 mean?" AP averaged over IoU thresholds and classes.
- "Segment tumours in scans." U-Net, Dice + cross-entropy, patient-level splits, per-structure Dice/IoU.

--- revise
### IoU and NMS
? IoU formula? :: Intersection / (area A + area B − intersection).
? Intersection width? :: max(0, min(x2a, x2b) − max(x1a, x1b)).
? Usual IoU threshold for a correct detection? :: 0.5 (COCO also averages 0.5–0.95).
? Greedy NMS steps? :: Sort by score; keep the best; drop boxes with IoU > threshold; repeat.
? Soft-NMS? :: Decays scores of overlapping boxes instead of removing them (crowds).

### Detectors
? Two-stage detector? :: Region proposals (RPN with anchors), then classify and refine each (Faster R-CNN).
? One-stage detector? :: Dense predictions in one pass (YOLO, SSD, RetinaNet): faster.
? Why focal loss in RetinaNet? :: Huge numbers of easy background locations.
? FPN purpose? :: Multi-scale features so small objects are detected on high-resolution maps.
? DETR? :: Set prediction with object queries and Hungarian matching: no anchors, no NMS.

### Evaluation and segmentation
? mAP? :: Average precision per class (area under PR), averaged over classes (and IoU thresholds).
? Semantic vs instance segmentation? :: Class per pixel vs separate mask per object.
? U-Net's key idea? :: Encoder–decoder with skip connections for fine detail.
? Dice loss? :: 1 − 2|A∩B|/(|A|+|B|): good for small structures.
? SAM? :: Promptable segmentation of any object from points, boxes or text.

--- notes
## IoU
inter = max(0, min(x2)−max(x1)) · max(0, min(y2)−max(y1)); union = areaA + areaB − inter.
Correct detection: IoU ≥ 0.5.
## NMS
Sort by score → keep top → drop IoU > thr → repeat (per class). O(n²); vectorise. Soft-NMS for crowds.
## Detectors
Two-stage: RPN + anchors → RoI Align → classify/refine (Faster R-CNN): accurate.
One-stage: YOLO/SSD/RetinaNet: dense, fast; focal loss; anchor-free (FCOS, CenterNet, new YOLO).
FPN for scale. DETR: object queries + Hungarian matching, no anchors/NMS. Open-vocab: OWL-ViT, Grounding DINO.
Box losses: smooth L1, GIoU/DIoU.
## mAP
Per class: match by IoU, PR curve → AP; mean over classes. COCO mAP@[.5:.95]; AP50; by size.
## Segmentation
Semantic: FCN, U-Net (skips), DeepLab (dilated). CE + Dice. mIoU.
Instance: Mask R-CNN. Panoptic. SAM promptable.
## Design
Label cost (boxes > tags; masks more; SAM-assist). Small objects: resolution, FPN, tiling. Real-time: one-stage, TensorRT, int8.
Video: detect every N frames + tracking (SORT/ByteTrack). Evaluate by size and condition.

--- doubts
Q: Why do detectors need NMS at all?
A: Dense detectors make predictions at many nearby locations and anchors, and several of them legitimately overlap the same object with high confidence. Without NMS you'd output many near-duplicate boxes per object. DETR avoids it by training each object query to claim one object exclusively.

Q: Why is mAP averaged over IoU thresholds from 0.5 to 0.95?
A: AP at 0.5 rewards roughly locating objects; averaging up to 0.95 also rewards tight, precise boxes. It distinguishes a detector that finds objects from one that also outlines them accurately.

Q: How do I detect very small objects in large images (satellite, document scans)?
A: Use higher input resolution or tile the image into overlapping crops, run the detector per tile and merge with NMS; use FPN features; anchor sizes (if any) matched to small objects; and augment with copy-paste of small objects. Evaluate AP for small objects separately.

--- exercises
[estimate] Box A = (0, 0, 4, 4), box B = (2, 2, 6, 6). Compute IoU.
A: Intersection: x from 2 to 4, y from 2 to 4: area 4. Each box has area 16. Union $= 16 + 16 - 4 = 28$. IoU $= 4/28 \approx 0.14$.

[design] Vectorise NMS for N boxes in NumPy.
A: Arrays `x1, y1, x2, y2, scores`; `areas = (x2-x1)*(y2-y1)`; `order = scores.argsort()[::-1]`. Loop while `order.size`: `i = order[0]`; keep it; compute intersections of `i` with `order[1:]` using `np.maximum`/`np.minimum` on all at once; `iou = inter / (areas[i] + areas[order[1:]] - inter)`; `order = order[1:][iou <= thr]`. One Python iteration per kept box, vectorised inside. For per-class NMS, offset boxes by class index × large constant so classes never overlap, then run once.

[choose] A retailer wants real-time detection of 5,000 product types on shelf cameras, with new products added weekly. One-stage detector with 5,000 classes, or something else?
A: Two steps: a class-agnostic product detector (one-stage, fast) finds product boxes; then an embedding model matches each crop against a reference gallery of product images (nearest-neighbour search). New products only need reference images added to the gallery, no detector retraining. Track across frames to smooth predictions; evaluate recall of detection and top-1 accuracy of matching separately.

--- pitfalls
- IoU code that returns negative intersections for disjoint boxes
- NMS across classes when classes should be handled separately
- Evaluating only AP50 when box tightness matters
- Ignoring small-object performance
- Running a heavy detector on every video frame instead of detect-and-track

--- quiz
Q: Two identical boxes have IoU?
- 0
- 0.5
- *1
- 2
W: Intersection equals union.

Q: What does NMS remove?
- Low-resolution feature maps
- *Lower-scoring boxes that overlap a kept box above an IoU threshold
- Background pixels
- Anchors outside the image
W: It keeps one box per object.

Q: Which detector removes the need for anchors and NMS through set prediction?
- Faster R-CNN
- YOLOv3
- *DETR
- SSD
W: Hungarian matching assigns one query per object.

Q: Which architecture is the classic choice for medical image segmentation?
- AlexNet
- *U-Net
- VGG
- YOLO
W: Encoder–decoder with skip connections preserves fine detail.

--- sources
- paper :: Faster R-CNN: Towards Real-Time Object Detection with Region Proposal Networks :: Ren et al. (2015) :: https://arxiv.org/abs/1506.01497
- paper :: You Only Look Once: Unified, Real-Time Object Detection :: Redmon et al. (2016) :: https://arxiv.org/abs/1506.02640
- paper :: End-to-End Object Detection with Transformers (DETR) :: Carion et al., FAIR (2020) :: https://arxiv.org/abs/2005.12872
- paper :: U-Net: Convolutional Networks for Biomedical Image Segmentation :: Ronneberger, Fischer, Brox (2015) :: https://arxiv.org/abs/1505.04597
